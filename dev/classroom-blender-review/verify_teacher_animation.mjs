import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from '../../web/frontend/node_modules/typescript/lib/typescript.js';

async function importTypeScript(path) {
  const source = readFileSync(path, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
}

const perf = await importTypeScript('web/frontend/src/features/room/classroomPerformance.ts');
const source = readFileSync('web/frontend/public/generated/teacher-room-v2.glb');
const jsonLength = source.readUInt32LE(12);
assert.equal(source.toString('ascii', 16, 20), 'JSON', 'GLB JSON chunk is present');
const gltf = JSON.parse(source.subarray(20, 20 + jsonLength).toString('utf8').trimEnd());
const clipNames = gltf.animations.map((clip) => clip.name);

class MockViewer {
  availableAnimations = clipNames;
  appendedAnimations = [];
  listeners = new Map();
  calls = [];
  addEventListener(name, fn) { this.listeners.set(name, fn); }
  removeEventListener(name, fn) { if (this.listeners.get(name) === fn) this.listeners.delete(name); }
  appendAnimation(name, options) {
    this.calls.push({ type: 'append', name, options });
    if (!this.appendedAnimations.includes(name)) this.appendedAnimations.push(name);
  }
  detachAnimation(name, options) {
    this.calls.push({ type: 'detach', name, options });
    this.appendedAnimations = this.appendedAnimations.filter((clip) => clip !== name);
  }
  finish(name) {
    this.appendedAnimations = this.appendedAnimations.filter((clip) => clip !== name);
    this.listeners.get('finished')?.();
  }
}

const allSignals = {
  logicalCores: 4, deviceMemoryGb: 8, devicePixelRatio: 1, viewportPixels: 1280 * 720,
  webgl2: true, acceleratedWebgl: true, renderer: 'Intel HD Graphics 620',
  maxTextureSize: 8192, maxRenderbufferSize: 8192, vertexUniformVectors: 256,
  fragmentUniformVectors: 128, offscreenCanvas: true, imageBitmap: true,
  jsHeapLimitMb: 1024, saveData: false, effectiveConnectionType: null,
  connectionRttMs: null, prefersReducedMotion: false,
};
const assessment = { score: 35, tier: 'minimal', signals: allSignals };
const minimal = perf.createClassroomPerformanceProfile('minimal', assessment);
assert.equal(minimal.ambientIdleAnimation, true, 'Minimal keeps ambient breathing idle');
const reduced = perf.createClassroomPerformanceProfile('minimal', {
  ...assessment,
  signals: { ...allSignals, prefersReducedMotion: true },
});
assert.equal(reduced.ambientIdleAnimation, false, 'Reduced motion disables ambient idle');
for (const tier of ['cinematic', 'high', 'balanced', 'efficient', 'minimal']) {
  assert.equal(perf.createClassroomPerformanceProfile(tier, assessment).ambientIdleAnimation, true, `${tier} enables idle`);
}

const controllerModule = await importTypeScript('web/frontend/src/features/room/teacherAnimationController.ts');
const mock = new MockViewer();
const controller = controllerModule.createTeacherAnimationController(mock, undefined, minimal);
controller.playGreeting();
const greetingBody = mock.calls.find((call) => call.type === 'append' && call.options.modelIndex === 1 && call.name.includes('Greeting'));
const greetingFace = mock.calls.find((call) => call.type === 'append' && call.options.modelIndex === 1 && call.name.endsWith('_Face'));
assert.ok(greetingBody, 'Greeting body clip is requested on Teacher mixer 1');
assert.ok(greetingFace, 'Greeting facial clip is requested on Teacher mixer 1');
mock.finish(greetingBody.name);
mock.finish(greetingFace.name);
assert.ok(mock.appendedAnimations.includes('NOVA_Idle_Loop_HandDynamics'), 'Greeting completion restores visible hand-dynamics idle');
assert.ok(mock.appendedAnimations.includes('NOVA_Idle_Loop_HandDynamics_Face'), 'Greeting completion restores facial idle');

controller.setPerformanceProfile(reduced);
assert.ok(!mock.appendedAnimations.includes('NOVA_Idle_Loop_HandDynamics'), 'Reduced motion stops body idle');
assert.ok(!mock.appendedAnimations.includes('NOVA_Idle_Loop_HandDynamics_Face'), 'Reduced motion stops facial idle');
controller.playSpeaking();
const speakingCallStart = mock.calls.length;
controller.playSpeaking();
const speakingClips = mock.calls.slice(speakingCallStart)
  .filter((call) => call.type === 'append' && call.options.modelIndex === 1)
  .map(({ name, options }) => ({ name, modelIndex: options.modelIndex }));
assert.ok(speakingClips.some((call) => call.name.includes('Explain_Conversational_Loop') || call.name.includes('Speaking_Loops')), 'Speaking clips remain available under reduced motion');
assert.ok(mock.appendedAnimations.some((name) => name.includes('Explain_Conversational_Loop') || name.includes('Speaking_Loops')), 'Speaking loop remains active');
controller.dispose();
assert.equal(mock.listeners.size, 0, 'Dispose removes the finished listener');

const reducedViewer = new MockViewer();
const reducedController = controllerModule.createTeacherAnimationController(reducedViewer, undefined, reduced);
reducedController.playGreeting();
for (const name of [...reducedViewer.appendedAnimations]) reducedViewer.finish(name);
assert.ok(!reducedViewer.appendedAnimations.some((name) => name.includes('Idle')), 'One-shot completion does not restart idle under reduced motion');
reducedController.dispose();

const gestureViewer = new MockViewer();
const gestureController = controllerModule.createTeacherAnimationController(gestureViewer, undefined, minimal);
const usedClips = {};
for (const [label, action] of [
  ['listening', () => gestureController.playListening()],
  ['thinking', () => gestureController.playThinking()],
  ['explaining', () => gestureController.playExplaining()],
  ['pointing', () => gestureController.playPointing()],
  ['positive reaction', () => gestureController.playHappy()],
  ['board writing', () => gestureController.playWriteBoard()],
]) {
  const before = gestureViewer.calls.length;
  action();
  const selected = gestureViewer.calls.slice(before).filter((call) => call.type === 'append');
  assert.ok(selected.some((call) => call.options.modelIndex === 1), `${label} uses Teacher mixer 1`);
  if (label === 'explaining') {
    assert.ok(selected.some((call) => call.name === 'NOVA_Teacher_Human_Explain_Conversational_Loop' && call.options.repetitions === null), 'Explaining remains in a conversational loop while the learner reads');
  }
  usedClips[label] = selected.map(({name, options}) => ({name, modelIndex: options.modelIndex, repetitions: options.repetitions ?? null}));
  gestureController.stop();
}
gestureController.dispose();

const ambientViewer = new MockViewer();
const ambientController = controllerModule.createTeacherAnimationController(ambientViewer, undefined, minimal);
ambientController.playIdle();
const idleClip = ambientViewer.appendedAnimations.find((name) => name === 'NOVA_Idle_Loop_HandDynamics');
assert.ok(idleClip, 'Teacher enters the visible idle loop');
// The real timer is intentionally low-frequency; verify the complete authored
// movement library is available to the ambient choreography independently.
const ambientNames = ['NOVA_Human_Step_Side_Left','NOVA_Human_Step_Side_Right','NOVA_Human_Walk_InPlace_Loop','NOVA_Teacher_Human_Explain_Conversational_Loop','NOVA_Teacher_Human_Point_Board_Upper_Right','NOVA_Teacher_Board_Work_Step_Back_And_Review'];
for (const name of ambientNames) assert.ok(clipNames.includes(name), `Ambient movement clip is present: ${name}`);
ambientController.dispose();

console.log(JSON.stringify({
  result: 'PASS',
  clips: clipNames.length,
  graphicsTiersIdleEnabled: ['cinematic','high','balanced','efficient','minimal'],
  minimalReducedMotionIdle: reduced.ambientIdleAnimation,
  greetingRestoresVisibleHandDynamicsIdle: true,
  reducedMotionSuppressesBodyAndFaceIdle: true,
  roleAnimationsRetained: ['listening','thinking','explaining-loop','pointing','happy','board-writing'],
  ambientMovementClips: ['step-left','step-right','walk-in-place','explain','point-to-board','step-back-review'],
  teacherMixerIndex: 1,
  speakingClips,
  usedClips,
}, null, 2));
