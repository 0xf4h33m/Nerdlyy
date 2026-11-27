import assert from 'node:assert/strict';
import { Type } from 'typebox';
import { Value } from 'typebox/value';
import { createAiSystem, ENGINE_PACKAGE_MANIFEST } from '@nerdlyy/ai-system';
import { BRAIN_VERSION, createBrain, MemoryRepositories, MockModelProvider } from '@nerdlyy/brain';
import { normalizeTextInput, adaptBrainResponse, streamTextChunks, TextInputSchema } from '@nerdlyy/text';
import { calculateRms, VoiceSession } from '@nerdlyy/voice';
import { renderSceneToSvg, simulateAt, VisualSceneSchema } from '@nerdlyy/renderer';
import { BoardPresentationSchema, presentationFromBrainResponse, validateBoardPresentation } from '@nerdlyy/board';
import { adaptBrainBehaviour, resolveTeacherClipPlan } from '@nerdlyy/teacher-animation';
import { SessionCoordinator, SessionTurnPlanSchema } from '@nerdlyy/session-sync';
import { getRoomPreset, RoomPreferencesSchema } from '@nerdlyy/room-controller';
import { LearningEngine, LearningPlanSchema, MemoryLearningRepository, AssessmentResultSchema, BrainObservationBatchSchema, MasteryProfileSchema } from '@nerdlyy/learning';

const principal = { applicationId: 'external-consumer', tenantId: 'tenant-a', userId: 'learner-a', roles: [] };
const repositories = new MemoryRepositories();
const baseMockProvider = new MockModelProvider();
const projectileScene = {
  version: '1', kind: 'simulation', title: 'Projectile motion at 45 degrees', width: 720, height: 420,
  xRange: { min: 0, max: 26 }, yRange: { min: -1, max: 8 }, gravity: { x: 0, y: -9.81 },
  duration: 2.2, timeStep: 0.05, groundY: 0, restitution: 0,
  bodies: [{ id: 'projectile', position: { x: 0, y: 0 }, velocity: { x: 11.3137, y: 11.3137 }, radius: 0.35, color: '#39D98A' }],
};
const observedModelRequests = [];
const observedBrainEvents = [];
class AsyncTextQueue {
  values = [];
  waiters = [];
  closed = false;
  push(value) {
    const waiter = this.waiters.shift();
    if (waiter) waiter({ value, done: false });
    else this.values.push(value);
  }
  close() {
    this.closed = true;
    for (const waiter of this.waiters.splice(0)) waiter({ value: undefined, done: true });
  }
  [Symbol.asyncIterator]() { return this; }
  next() {
    const value = this.values.shift();
    if (value !== undefined) return Promise.resolve({ value, done: false });
    if (this.closed) return Promise.resolve({ value: undefined, done: true });
    return new Promise((resolve) => this.waiters.push(resolve));
  }
}
const streamedTextQueue = new AsyncTextQueue();
const modelProvider = {
  providerId: 'offline-structured-fixture', modelId: 'projectile-motion-fixture',
  async generate(request) {
    observedModelRequests.push(request);
    if (request.task === 'analysis') return baseMockProvider.generate(request);
    return {
      text: JSON.stringify({
        text: 'Projectile motion describes an object moving under gravity after launch. Assume a launch speed of 16 m/s at 45 degrees, with no air resistance. The horizontal velocity stays constant while gravity reduces the vertical velocity. The dotted path shows the trusted projectile simulation for this example.',
        contextUpdate: { summary: null },
        visuals: [{ id: 'projectile-path', purpose: 'Show how horizontal motion and downward gravity combine into a curved path.', altText: 'A projectile follows a curved path from launch to near ground level.', relatedBlockIds: ['brain-1', 'unknown-block'], scene: projectileScene }],
      }),
      provider: this.providerId, model: this.modelId,
      usage: { inputTokens: 120, outputTokens: 110, estimatedCostUsd: 0 },
    };
  },
  async stream(request, onDelta) {
    const result = await this.generate(request);
    if (request.task === 'response') {
      const textStart = result.text.indexOf('"text":"') + '"text":"'.length;
      const textEnd = result.text.indexOf('","contextUpdate"', textStart);
      const midpoint = textStart + Math.floor((textEnd - textStart) / 2);
      await onDelta(result.text.slice(0, midpoint));
      await onDelta(result.text.slice(midpoint));
    }
    return result;
  },
};
const brain = createBrain({
  modelProvider,
  repositories: { sessions: repositories, messages: repositories, memory: repositories, turns: repositories },
  events: { async publish(event) {
    observedBrainEvents.push(event);
    if (event.type === 'content.text.delta') streamedTextQueue.push(event.data.text);
    if (event.type === 'content.text.reset') streamedTextQueue.push({ type: 'reset', reason: event.data.reason });
  } },
  configuration: { modelGateway: { timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800, maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0 } },
});
const conversation = await brain.createSession(principal);
const learning = new LearningEngine({ repository: new MemoryLearningRepository() });
for (let index = 1; index <= 12; index += 1) await learning.recordAssessment('learner-scope-a', {
  version: '1', assessmentId: `consumer-assessment-${String(index).padStart(4, '0')}`,
  subjectId: 'physics', skillId: 'projectile-motion', outcome: 'correct', difficulty: 'standard', hintsUsed: 0,
  assessedAt: `2026-11-24T10:${String(index).padStart(2, '0')}:00.000Z`,
});
const brainObservations = await learning.toBrainObservations('learner-scope-a');
for (const observation of brainObservations.observations) await brain.saveLearnerObservation(principal, observation);

const voiceSession = new VoiceSession({ sessionId: 'external-voice-session', providers: {
  synthesis: { async *synthesize() { yield { version: '1', sequence: 0, mimeType: 'audio/wav', bytes: new Uint8Array([82, 73, 70, 70]), durationMs: 12 }; } },
} });
let browser;
const sessionSync = new SessionCoordinator({ sessionId: 'external-session', participants: {
  text: { execute: (action, context) => browser.execute('text.normalize', { version: '1', requestId: context.actionId, text: action.payload.text }, { requestId: context.actionId, signal: context.signal }) },
  visual: { execute: async (action, context) => { const svg = await browser.execute('renderer.svg', action.payload.scene, { requestId: context.actionId, signal: context.signal }); return { rendered: true, svgCharacters: String(svg).length }; } },
  board: { execute: async (action, context) => { const board = await browser.execute('board.validate', action.payload.presentation, { requestId: context.actionId, signal: context.signal }); return { presented: true, title: board.title, blockCount: board.steps.reduce((total, step) => total + step.blocks.length, 0) }; } },
  voice: { execute: (action, context) => browser.execute('voice.synthesize', { version: '1', requestId: context.actionId, text: action.payload.text, locale: 'en' }, { requestId: context.actionId, signal: context.signal }) },
  teacher: { execute: (action, context) => browser.execute('teacher.map-behaviour', action.payload.behaviour, { requestId: context.actionId, signal: context.signal }) },
  room: { execute: (action, context) => browser.execute('room.preset', action.payload.preset, { requestId: context.actionId, signal: context.signal }) },
} });
const sharedModule = (id, capabilities, extra = {}) => ({
  id, packageName: ENGINE_PACKAGE_MANIFEST[id].packageName, packageVersion: id === 'brain' ? BRAIN_VERSION : '0.1.0', runtime: ENGINE_PACKAGE_MANIFEST[id].defaultRuntime,
  capabilities, ...extra,
});

const server = createAiSystem({ systemId: 'consumer-server', runtime: 'server', engines: [
  sharedModule('brain', [{ name: 'brain.turn', inputSchema: Type.Object({ message: Type.String({ minLength: 1 }), requestId: Type.String() }, { additionalProperties: false }), outputSchema: Type.Unknown(), execute: (input, context) => brain.processTurn({ principal, sessionId: conversation.sessionId, message: input.message, requestId: input.requestId, signal: context.signal }) }], { stop: async () => { await brain.closeSession(principal, conversation.sessionId); } }),
  sharedModule('text', [
    { name: 'text.normalize', inputSchema: TextInputSchema, outputSchema: TextInputSchema, execute: (input) => normalizeTextInput(input) },
    { name: 'text.from-brain', inputSchema: Type.Unknown(), outputSchema: Type.Unknown(), execute: (input) => adaptBrainResponse(input) },
  ]),
  sharedModule('learning', [
    { name: 'learning.assess', inputSchema: Type.Object({ scopeId: Type.String(), result: AssessmentResultSchema }, { additionalProperties: false }), outputSchema: MasteryProfileSchema, execute: async (input) => (await learning.recordAssessment(input.scopeId, input.result)).profile },
    { name: 'learning.plan', inputSchema: Type.Object({ scopeId: Type.String() }, { additionalProperties: false }), outputSchema: LearningPlanSchema, execute: (input) => learning.buildPlan(input.scopeId, { now: '2026-11-24T12:00:00.000Z' }) },
    { name: 'learning.brain-observations', inputSchema: Type.Object({ scopeId: Type.String() }, { additionalProperties: false }), outputSchema: BrainObservationBatchSchema, execute: (input) => learning.toBrainObservations(input.scopeId) },
  ]),
  sharedModule('session-sync', [{ name: 'session.execute', inputSchema: SessionTurnPlanSchema, outputSchema: Type.Unknown(), execute: (input, context) => sessionSync.submit(input, { signal: context.signal }) }], { stop: () => sessionSync.close() }),
] });

browser = createAiSystem({ systemId: 'consumer-browser-model', runtime: 'browser', engines: [
  sharedModule('text', [{ name: 'text.normalize', inputSchema: TextInputSchema, outputSchema: TextInputSchema, execute: (input) => normalizeTextInput(input) }]),
  sharedModule('voice', [
    { name: 'voice.rms', inputSchema: Type.Array(Type.Number(), { maxItems: 8192 }), outputSchema: Type.Number(), execute: (samples) => calculateRms(samples) },
    { name: 'voice.synthesize', inputSchema: Type.Object({ version: Type.Literal('1'), requestId: Type.String(), text: Type.String(), locale: Type.Optional(Type.String()) }, { additionalProperties: false }), outputSchema: Type.Object({ chunks: Type.Integer(), bytes: Type.Integer() }, { additionalProperties: false }), execute: async (request) => { let chunks = 0; let bytes = 0; for await (const chunk of voiceSession.synthesize(request)) { chunks += 1; bytes += chunk.bytes.byteLength; } return { chunks, bytes }; } },
  ]),
  sharedModule('renderer', [{ name: 'renderer.svg', inputSchema: VisualSceneSchema, outputSchema: Type.String(), execute: (scene) => renderSceneToSvg(scene) }]),
  sharedModule('board', [{ name: 'board.validate', inputSchema: BoardPresentationSchema, outputSchema: BoardPresentationSchema, execute: (presentation) => validateBoardPresentation(presentation) }]),
  sharedModule('teacher-animation', [{ name: 'teacher.map-behaviour', inputSchema: Type.Object({ kind: Type.String(), intensity: Type.Optional(Type.Number()) }, { additionalProperties: false }), outputSchema: Type.Unknown(), execute: (input) => resolveTeacherClipPlan(adaptBrainBehaviour(input, 'consumer-event-0001')) }]),
  sharedModule('room-controller', [{ name: 'room.preset', inputSchema: Type.Union([Type.Literal('studio'), Type.Literal('cool'), Type.Literal('warm')]), outputSchema: RoomPreferencesSchema, execute: (preset) => getRoomPreset(preset) }]),
] });

const serverSnapshot = await server.start();
const browserSnapshot = await browser.start();
assert.deepEqual(serverSnapshot.engines.map((engine) => engine.id).sort(), ['brain', 'learning', 'session-sync', 'text']);
assert.deepEqual(browserSnapshot.engines.map((engine) => engine.id).sort(), ['board', 'renderer', 'room-controller', 'teacher-animation', 'text', 'voice']);

const normalized = await browser.execute('text.normalize', { version: '1', text: '  Explain inertia.  ', requestId: 'student-req-1' }, { requestId: 'call-text-1' });
assert.equal(normalized.text, 'Explain inertia.');
assert.ok(Number(await browser.execute('voice.rms', [0, 0.5, -0.5], { requestId: 'call-voice-1' })) > 0);
const diagram = { version: '1', kind: 'diagram', width: 640, height: 360, elements: [{ type: 'line', from: { x: 20, y: 20 }, to: { x: 200, y: 200 }, color: '#123456', width: 3 }] };
assert.match(String(await browser.execute('renderer.svg', diagram, { requestId: 'call-renderer-1' })), /<svg/u);
const presentation = { version: '1', id: 'lesson-1', title: 'Inertia', steps: [{ id: 'step-1', blocks: [{ id: 'heading-1', type: 'heading', level: 1, text: 'Inertia' }] }] };
assert.equal((await browser.execute('board.validate', presentation, { requestId: 'call-board-1' })).title, 'Inertia');
assert.ok((await browser.execute('teacher.map-behaviour', { kind: 'explain', intensity: 0.8 }, { requestId: 'call-teacher-1' })).bodyClip);
assert.equal((await browser.execute('room.preset', 'cool', { requestId: 'call-room-1' })).preset, 'cool');

const assessment = await server.execute('learning.assess', { scopeId: 'learner-scope-a', result: {
  version: '1', assessmentId: 'consumer-assessment-final', subjectId: 'physics', skillId: 'projectile-motion', outcome: 'correct', difficulty: 'standard', hintsUsed: 0, assessedAt: '2026-11-24T11:00:00.000Z',
} }, { requestId: 'call-learning-1' });
assert.equal(assessment.evidenceCount, 13);
const textStreamOutput = (async () => {
  let text = '';
  for await (const event of streamTextChunks(streamedTextQueue, { requestId: 'consumer-text-stream-1' })) {
    if (event.type === 'text.delta') text += event.text;
    if (event.type === 'text.reset') text = '';
  }
  return text;
})();
const brainTurn = await server.execute('brain.turn', { message: 'Explain projectile motion using what I have already learned.', requestId: 'consumer-brain-request-1' }, { requestId: 'call-brain-1' });
streamedTextQueue.close();
const streamedText = observedBrainEvents.filter((event) => event.type === 'content.text.delta');
assert.ok(streamedText.length >= 2);
assert.equal(streamedText.map((event) => event.data.text).join(''), brainTurn.response.text);
assert.equal(await textStreamOutput, brainTurn.response.text);
assert.ok(streamedText.every((event) => event.data.provisional === true));
assert.equal(observedBrainEvents.at(-1).type, 'turn.completed');
const textDocument = await server.execute('text.from-brain', brainTurn, { requestId: 'call-text-brain-1' });
assert.match(textDocument.text, /projectile motion/i);
assert.equal(textDocument.origin.contractVersion, '3');
const responsePrompt = observedModelRequests.find((request) => request.task === 'response');
assert.ok(responsePrompt);
assert.match(responsePrompt.messages.find((message) => message.role === 'system').content, /Strategy:/u);
assert.match(responsePrompt.messages.find((message) => message.role === 'system').content, /visual-protocol v1/u);
assert.match(responsePrompt.messages.find((message) => message.role === 'system').content, /Never emit executable rendering code/u);
assert.equal(brainTurn.response.presentation.visuals.length, 1);
assert.deepEqual(brainTurn.response.presentation.visuals[0].relatedBlockIds, ['brain-1']);
const lessonBoard = presentationFromBrainResponse(brainTurn, { id: 'projectile-motion', title: 'Projectile motion' });
const checkedBoard = validateBoardPresentation(lessonBoard);
const visualBlock = checkedBoard.steps[0].blocks.find((block) => block.type === 'visual');
assert.ok(visualBlock);
const renderedProjectile = await browser.execute('renderer.svg', visualBlock.scene, { requestId: 'call-projectile-svg-1' });
assert.match(String(renderedProjectile), /<svg/u);
for (const [angle, speed] of [[30, 12], [45, 16], [60, 20]]) {
  const radians = angle * Math.PI / 180;
  const scene = { ...projectileScene, duration: 2, timeStep: 0.01, bodies: [{ ...projectileScene.bodies[0], position: { x: 0, y: 0 }, velocity: { x: speed * Math.cos(radians), y: speed * Math.sin(radians) } }] };
  const frame = simulateAt(scene, 1);
  const repeated = simulateAt(scene, 1);
  assert.deepEqual(frame, repeated);
  assert.ok(Math.abs(frame.bodies[0].position.x - speed * Math.cos(radians)) < 0.001);
  assert.ok(Math.abs(frame.bodies[0].position.y - (speed * Math.sin(radians) - 4.905)) < 0.06);
}
const voiceOutput = await browser.execute('voice.synthesize', { version: '1', requestId: 'voice-projectile-1', text: textDocument.text, locale: 'en' }, { requestId: 'call-projectile-voice-1' });
assert.equal(voiceOutput.chunks, 1);
const coordinated = await server.execute('session.execute', {
  version: '1', turnId: 'consumer-turn-1', requestId: 'consumer-session-request-1',
  actions: [
    { version: '1', id: 'lesson-text', capability: 'text', command: 'text.present', payload: { text: textDocument.text }, failurePolicy: 'continue' },
    { version: '1', id: 'lesson-visual', capability: 'visual', command: 'visual.render', payload: { scene: visualBlock.scene }, failurePolicy: 'continue' },
    { version: '1', id: 'lesson-board', capability: 'board', command: 'board.present', payload: { presentation: lessonBoard }, failurePolicy: 'continue' },
    { version: '1', id: 'lesson-voice', capability: 'voice', command: 'voice.speak', payload: { text: textDocument.text }, failurePolicy: 'continue' },
    { version: '1', id: 'lesson-teacher', capability: 'teacher', command: 'teacher.react', payload: { behaviour: brainTurn.behaviours[0] ?? { kind: 'explain', intensity: 0.8 } }, failurePolicy: 'continue' },
    { version: '1', id: 'lesson-room', capability: 'room', command: 'room.preset', payload: { preset: 'cool' }, failurePolicy: 'continue' },
  ],
}, { requestId: 'call-session-1' });
assert.equal(coordinated.status, 'completed');
assert.equal(coordinated.actions.length, 6);
const partialPresentation = await server.execute('session.execute', {
  version: '1', turnId: 'consumer-turn-partial', requestId: 'consumer-session-request-partial',
  actions: [
    { version: '1', id: 'bad-visual', capability: 'visual', command: 'visual.render', payload: { scene: { version: '1', kind: 'unsafe' } }, failurePolicy: 'continue' },
    { version: '1', id: 'valid-text', capability: 'text', command: 'text.present', payload: { text: textDocument.text }, failurePolicy: 'continue' },
  ],
}, { requestId: 'call-session-partial-1' });
assert.equal(partialPresentation.status, 'partial');
assert.equal(partialPresentation.actions[0].status, 'failed');
assert.equal(partialPresentation.actions[1].status, 'completed');
assert.match(textDocument.text, /projectile motion/i);
const bridgeCheck = await learning.toBrainObservations('learner-scope-a');
assert.ok(Value.Check(BrainObservationBatchSchema, bridgeCheck));

await browser.close();
await voiceSession.close();
await server.close();
console.log('Consumer installed all nine engines; offline streamed model fixture → Brain v3 → Text/Voice/Renderer/Board passed, Session Sync coordinated six engines, and a visual failure left text successful.');

