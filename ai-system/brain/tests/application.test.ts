import { describe, expect, it, vi } from 'vitest';
import { createTestBrain } from '../src/testing/index.js';
import { BrainError, createBrain, createMemoryRepositories, MockModelProvider, StaticCapabilityRegistry } from '../src/index.js';
import type { IntentAnalysis, ModelProvider } from '../src/index.js';

function answerProvider(onTask: (task: 'analysis' | 'response') => void): ModelProvider {
  return {
    providerId: 'test', modelId: 'test-model',
    async generate(request) {
      onTask(request.task);
      const text = 'The answer is grounded in the supplied question and context.';
      return {
        text: request.task === 'analysis'
          ? JSON.stringify({
            intent: 'step-by-step', objective: 'Compare the two motions and derive a relationship',
            complexity: 'complex', confidence: 0.94, ambiguous: false, needsClarification: false,
            learnerLevel: 'unknown', candidateStrategies: ['mathematical-derivation', 'conceptual-breakdown'],
          } satisfies IntentAnalysis)
          : JSON.stringify({ text, contextUpdate: { summary: null }, visuals: [] }),
        provider: this.providerId,
        model: this.modelId,
        usage: { inputTokens: 40, outputTokens: 24, estimatedCostUsd: 0 },
      };
    },
  };
}

describe('in-process Brain application', () => {
  it('rejects malformed session and turn identifiers at the application boundary', async () => {
    const fixture = createTestBrain();
    await expect(fixture.brain.createSession(fixture.principal, { sessionId: 'bad/id-0001' }))
      .rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    const session = await fixture.brain.createSession(fixture.principal);
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, turnId: 'bad/id-0001', message: 'Explain inertia.',
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: 'bad/id-0001', message: 'Explain inertia.',
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });

  it('injects trusted host-only teaching instructions into the system message', async () => {
    let systemContent = '';
    const model: ModelProvider = {
      providerId: 'test', modelId: 'trusted-prompt',
      async generate(request) {
        systemContent = request.messages.filter((message) => message.role === 'system').map((message) => message.content).join('\n');
        return {
          text: JSON.stringify({ text: 'A focused teaching response.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 30, outputTokens: 12, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain the topic.',
      systemPrompt: 'Teacher PATH TUTOR TEST CONTRACT: follow the active learner checkpoint.',
    });
    expect(systemContent).toContain('Teacher PATH TUTOR TEST CONTRACT');
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Another question.',
      systemPrompt: 'x'.repeat(20_001),
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });


  it('carries validated summaries and evidence into a separate session for the same learner', async () => {
    let responseCount = 0;
    let secondSessionContext = '';
    const model: ModelProvider = {
      providerId: 'test', modelId: 'persistent-memory',
      async generate(request) {
        if (request.task === 'analysis') {
          return {
            text: JSON.stringify({ intent: 'question', objective: 'Continue the project plan', complexity: 'simple', confidence: 0.95, ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [] }),
            provider: this.providerId, model: this.modelId, usage: { inputTokens: 20, outputTokens: 10, estimatedCostUsd: 0 },
          };
        }
        responseCount += 1;
        if (responseCount > 1) secondSessionContext = request.messages.map((message) => message.content).join('\n');
        return {
          text: JSON.stringify({
            text: 'Let us continue with the next project step.',
            contextUpdate: responseCount === 1 ? {
              summary: 'The learner is building a Python study project and chose SQLite for local progress storage.',
              memoryCandidates: [{ category: 'knowledge', kind: 'demonstrated-skill', value: 'Can explain why SQLite fits a local-first study app.', evidence: 'Compared local persistence needs and justified SQLite for the project.', confidence: 0.91 }],
            } : { summary: null },
            visuals: [],
          }),
          provider: this.providerId, model: this.modelId, usage: { inputTokens: 30, outputTokens: 18, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const firstSession = await fixture.brain.createSession(fixture.principal);
    await fixture.brain.processTurn({ principal: fixture.principal, sessionId: firstSession.sessionId, message: 'I chose SQLite for my Python study project.' });
    const secondSession = await fixture.brain.createSession(fixture.principal);
    await fixture.brain.processTurn({ principal: fixture.principal, sessionId: secondSession.sessionId, message: 'Continue the project plan.' });
    expect(secondSessionContext).toContain('The learner is building a Python study project');
    expect(secondSessionContext).toContain('Can explain why SQLite fits a local-first study app');
  });

  it('creates a session and stores a validated response under the host-supplied principal', async () => {
    const fixture = createTestBrain();
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal,
      turnId: 'turn-test-0001',
      sessionId: session.sessionId,
      message: 'Explain inertia simply.',
    });

    expect(response.teaching.intent).toBe('simplification');
    expect(response.version).toBe('3');
    expect(response.usage?.outputTokens).toBeGreaterThan(0);
    expect(response.turnId).toBe('turn-test-0001');
    expect(response.response.text).toContain('inertia');
    expect(response.decisionTrace.selectedAction).toBe('answer');
    expect(await fixture.brain.getTurn(fixture.principal, response.turnId)).toMatchObject({ sessionId: session.sessionId });
    const messages = await fixture.repositories.messages.listMessages({
      applicationId: fixture.principal.applicationId,
      tenantId: fixture.principal.tenantId,
      ...(fixture.principal.userId ? { userId: fixture.principal.userId } : {}),
      sessionId: session.sessionId,
    }, 10);
    expect(messages.map((message) => message.role)).toEqual(['user', 'assistant']);
  });

  it('classifies a simple question before generating a board-sized answer', async () => {
    const tasks: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'simple-board-scope',
      async generate(request) {
        tasks.push(request.task);
        return {
          text: request.task === 'analysis'
            ? JSON.stringify({ intent: 'explanation', objective: 'Explain inertia', complexity: 'simple', confidence: 0.96,
              ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [] })
            : JSON.stringify({ text: 'Inertia is an object’s resistance to a change in its motion.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId, usage: { inputTokens: 30, outputTokens: 18, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({ principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.' });
    expect(tasks).toEqual(['analysis', 'response']);
    expect(response.response.text.split(/\s+/u).length).toBeLessThan(30);
  });

  it('adds structured analysis for a compound, multi-step learning request', async () => {
    const tasks: string[] = [];
    const fixture = createTestBrain({ modelProvider: answerProvider((task) => tasks.push(task)) });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal,
      sessionId: session.sessionId,
      message: 'Compare projectile motion with horizontal motion, then derive their equations step by step.',
    });
    expect(tasks).toEqual(['analysis', 'response']);
    expect(response.teaching.intent).toBe('step-by-step');
    expect(response.teaching.strategy).toBe('mathematical-derivation');
    expect(response.decisionTrace.reasoningDepth).toBe('deep');
    expect(response.decisionTrace.stages).toContain('intent-analysis');
    expect(response.usage).toMatchObject({ inputTokens: 80, outputTokens: 48, estimatedCostUsd: 0 });
  });

  it('answers substantive questions when analysis is mildly ambiguous but no clarification is needed', async () => {
    const tasks: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'answer-ambiguous-topic',
      async generate(request) {
        tasks.push(request.task);
        return {
          text: request.task === 'analysis'
            ? JSON.stringify({
              intent: 'question', objective: 'Explain how photosynthesis works', complexity: 'moderate',
              confidence: 0.91, ambiguous: true, needsClarification: false,
              learnerLevel: 'unknown', candidateStrategies: ['conceptual-breakdown'],
            })
            : JSON.stringify({ text: 'Photosynthesis converts light energy into chemical energy in plants.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 35, outputTokens: 20, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId,
      message: 'Explain how photosynthesis works.',
    });
    expect(tasks).toEqual(['analysis', 'response']);
    expect(response.nextAction).toBe('continue');
    expect(response.response.text).toContain('Photosynthesis converts light energy');
  });

  it('asks a clarification and skips answer generation when a missing detail changes the task', async () => {
    const tasks: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'clarifier',
      async generate(request) {
        tasks.push(request.task);
        return {
          text: JSON.stringify({
            intent: 'problem-solving', objective: 'Solve the described problem', complexity: 'moderate',
            confidence: 0.92, ambiguous: true, needsClarification: true,
            clarificationQuestion: 'What value should I use for the launch angle?',
            learnerLevel: 'unknown', candidateStrategies: ['guided-exercise'],
          }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 35, outputTokens: 20, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId,
      message: 'Help me solve this projectile motion problem.',
    });
    expect(tasks).toEqual(['analysis']);
    expect(response.nextAction).toBe('clarify');
    expect(response.response.text).toContain('launch angle');
  });

  it('does not emit capability work when it decides to clarify a visual request', async () => {
    const model: ModelProvider = {
      providerId: 'test', modelId: 'clarifier',
      async generate(request) {
        if (request.task !== 'analysis') throw new Error('Response generation should not run after clarification.');
        return {
          text: JSON.stringify({
            intent: 'visual-request', objective: 'Create a graph and explain its trend', complexity: 'complex',
            confidence: 0.95, ambiguous: true, needsClarification: true,
            clarificationQuestion: 'Which quantities should the graph compare?',
            learnerLevel: 'unknown', candidateStrategies: ['visual-explanation'],
          }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 40, outputTokens: 20, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({
      modelProvider: model,
      capabilities: new StaticCapabilityRegistry(['show_graph']),
    });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId,
      message: 'Show me a graph and then explain the trend.',
    });
    expect(response.nextAction).toBe('clarify');
    expect(response.capabilities).toEqual([]);
  });

  it('does not call a model after an explicit interruption', async () => {
    let calls = 0;
    const model: ModelProvider = {
      providerId: 'test', modelId: 'unused',
      async generate() {
        calls += 1;
        return { text: '{"text":"unexpected"}', provider: this.providerId, model: this.modelId, usage: { inputTokens: 1, outputTokens: 1 } };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({ principal: fixture.principal, sessionId: session.sessionId, message: 'Stop, that is enough for now.' });
    expect(calls).toBe(0);
    expect(response.nextAction).toBe('finish');
    expect(response.completion.state).toBe('interrupted');
    expect(response.behaviours).toContainEqual({ kind: 'listen', intensity: 0.2 });
  });

  it('keeps sessions scoped to the verified tenant identity', async () => {
    const fixture = createTestBrain();
    const session = await fixture.brain.createSession(fixture.principal);
    const other = { ...fixture.principal, tenantId: 'other-tenant' };
    await expect(fixture.brain.processTurn({ principal: other, sessionId: session.sessionId, message: 'hello' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await fixture.brain.getTurn(other, 'turn-test-0001')).toBeUndefined();
  });

  it('supports scoped learner context updates without converting inferences into facts', async () => {
    const fixture = createTestBrain();
    await fixture.brain.saveLearnerObservation(fixture.principal, {
      observationId: 'observation-0001', kind: 'knowledge-level', value: 'developing',
      status: 'verified', source: 'host-assessment', confidence: 1,
      createdAt: '2026-11-23T00:00:00.000Z', expiresAt: null,
    });
    await expect(fixture.brain.listLearnerObservations(fixture.principal)).resolves.toHaveLength(1);
    expect(await fixture.brain.deleteLearnerObservation(fixture.principal, 'observation-0001')).toBe(true);
    await expect(fixture.brain.listLearnerObservations(fixture.principal)).resolves.toEqual([]);
  });

  it('requires a verified user identity before reading or deleting learner memory', async () => {
    const fixture = createTestBrain();
    const anonymous = {
      applicationId: fixture.principal.applicationId,
      tenantId: fixture.principal.tenantId,
      roles: fixture.principal.roles,
    };
    await expect(fixture.brain.listLearnerObservations(anonymous)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(fixture.brain.deleteLearnerObservation(anonymous, 'observation-0001'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('cancels a provider call by host-scoped turn id', async () => {
    let calls = 0;
    const blocking: ModelProvider = {
      providerId: 'test', modelId: 'blocking',
      async generate() {
        calls += 1;
        return new Promise(() => {});
      },
    };
    const fixture = createTestBrain({ modelProvider: blocking });
    const session = await fixture.brain.createSession(fixture.principal);
    const pending = fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-cancel-0001',
      sessionId: session.sessionId, message: 'Please explain inertia.',
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(calls).toBe(1);
    expect(fixture.brain.cancelTurn(fixture.principal, 'turn-cancel-0001')).toBe(true);
    await expect(pending).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
  });

  it('does not start model work when the caller signal is already aborted', async () => {
    let calls = 0;
    const model: ModelProvider = {
      providerId: 'test', modelId: 'unused',
      async generate() {
        calls += 1;
        return { text: '{"text":"unexpected"}', provider: this.providerId, model: this.modelId, usage: { inputTokens: 1, outputTokens: 1 } };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const controller = new AbortController();
    controller.abort();
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.', signal: controller.signal,
    })).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(calls).toBe(0);
  });

  it('reserves a turn ID before async repository checks so concurrent duplicates do not call the model twice', async () => {
    let calls = 0;
    const blocking: ModelProvider = {
      providerId: 'test', modelId: 'blocking',
      async generate() {
        calls += 1;
        return new Promise(() => {});
      },
    };
    const fixture = createTestBrain({ modelProvider: blocking });
    const session = await fixture.brain.createSession(fixture.principal);
    const pending = fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-duplicate-01',
      sessionId: session.sessionId, message: 'Explain inertia.',
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-duplicate-01',
      sessionId: session.sessionId, message: 'Explain inertia.',
    })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(calls).toBe(1);
    fixture.brain.cancelTurn(fixture.principal, 'turn-duplicate-01');
    await expect(pending).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
  });

  it('rounds fractional performance timing before creating the model-stage deadline', async () => {
    const fixture = createTestBrain({ configuration: { turnTimeoutMs: 55_000 } });
    const session = await fixture.brain.createSession(fixture.principal);
    const realNow = globalThis.performance.now.bind(globalThis.performance);
    const now = vi.spyOn(globalThis.performance, 'now')
      .mockReturnValueOnce(1_000)
      .mockReturnValueOnce(1_008.964091)
      .mockImplementation(realNow);

    try {
      const response = await fixture.brain.processTurn({
        principal: fixture.principal,
        sessionId: session.sessionId,
        message: 'Explain inertia simply.',
      });
      expect(response.response.text).toBeTruthy();
      expect(now).toHaveBeenCalled();
    } finally {
      now.mockRestore();
    }
  });

  it('applies its deadline while waiting on host repository reads', async () => {
    const repositories = createMemoryRepositories();
    const baseBrain = createBrain({
      modelProvider: new MockModelProvider(), repositories,
      configuration: { modelGateway: {
        timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
        maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
      } },
    });
    const principal = { applicationId: 'deadline-app', tenantId: 'tenant', userId: 'learner', roles: [] };
    const session = await baseBrain.createSession(principal);
    const slowRepositories = {
      ...repositories,
      sessions: {
        create: repositories.sessions.create.bind(repositories.sessions),
        getSession: async () => new Promise<never>(() => {}),
        close: repositories.sessions.close.bind(repositories.sessions),
      },
    };
    const brain = createBrain({
      modelProvider: new MockModelProvider(), repositories: slowRepositories,
      configuration: { modelGateway: {
        timeoutMs: 20, maxInputTokens: 8_000, maxOutputTokens: 800,
        maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
      } },
    });
    await expect(brain.processTurn({
      principal, sessionId: session.sessionId, message: 'Explain inertia.',
    })).rejects.toMatchObject({ code: 'PROVIDER_TIMEOUT' });
  });

  it('returns a committed response even if the host logger or event publisher throws', async () => {
    const fixture = createTestBrain({
      logger: {
        debug() {}, info() { throw new Error('logger failed'); }, warn() { throw new Error('logger failed'); }, error() {},
      },
      events: { async publish() { throw new Error('event store failed'); } },
    });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    expect(await fixture.brain.getTurn(fixture.principal, response.turnId)).toBeDefined();
  });

  it('does not let a nonresponsive event publisher hold up the committed turn result', async () => {
    const fixture = createTestBrain({
      events: {
        async publish(event) {
          if (event.type === 'turn.started') return new Promise<void>(() => {});
        },
      },
    });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    expect(await fixture.brain.getTurn(fixture.principal, response.turnId)).toBeDefined();
  });

  it('degrades optional context failures but fails closed when the atomic turn commit fails', async () => {
    for (const failure of ['context', 'memory', 'commit'] as const) {
      const repositories = createMemoryRepositories();
      const brain = createBrain({
        modelProvider: new MockModelProvider(), repositories,
        configuration: { modelGateway: {
          timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
          maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
        } },
      });
      const principal = { applicationId: 'failure-app', tenantId: 'failure-tenant', userId: 'learner', roles: [] };
      const session = await brain.createSession(principal);
      if (failure === 'context') {
        repositories.messages.listMessages = async () => { throw new Error('private database detail'); };
      } else if (failure === 'memory') {
        repositories.memory.listObservations = async () => { throw new Error('private memory detail'); };
      } else {
        repositories.turns.commitTurn = async () => { throw new Error('private transaction detail'); };
      }
      const turn = brain.processTurn({
        principal, sessionId: session.sessionId, message: 'Explain inertia.',
      });
      if (failure === 'commit') {
        await expect(turn).rejects.toMatchObject({ code: 'PERSISTENCE_UNAVAILABLE' });
      } else {
        await expect(turn).resolves.toMatchObject({
          response: { text: expect.any(String) },
          completion: { state: 'complete' },
        });
      }
    }
  });

  it('returns a calm, stored learner-facing fallback when provider authentication fails', async () => {
    const unavailable: ModelProvider = {
      providerId: 'test', modelId: 'unavailable',
      async generate() {
        throw new BrainError('PROVIDER_AUTH_FAILED', 'Provider credentials were rejected.', false, {
          details: { provider: 'test', upstreamStatus: 401 },
        });
      },
    };
    const fixture = createTestBrain({ modelProvider: unavailable });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    expect(response.decisionTrace.selectedAction).toBe('safe-fallback');
    expect(response.response.text).toBe('I’m having a little trouble preparing that explanation right now. Please try again in a moment.');
    expect(JSON.stringify(response)).not.toContain('private provider detail');
    expect(response.response.text).not.toMatch(/provider|API|key|error|failed/i);
  });

  it('validates versioned structured input, bounds content parts, and marks media references unprocessed', async () => {
    const seen: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'input-contract',
      async generate(request) {
        seen.push(request.messages.map((message) => message.content).join('\n'));
        return {
          text: JSON.stringify({ text: 'I can help, but I cannot inspect the attached image yet.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 40, outputTokens: 20, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal,
      version: '1',
      requestId: 'request-content-0001',
      sessionId: session.sessionId,
      message: 'Explain this picture.',
      content: [
        { type: 'text', text: 'It shows a ball rolling down a ramp.' },
        { type: 'reference', referenceId: 'upload:image-42', mediaType: 'image' },
      ],
    });
    expect(response.requestId).toBe('request-content-0001');
    expect(response.response.blocks[0]?.type).toBe('paragraph');
    expect(seen.join('\n')).toContain('Unprocessed image reference: upload:image-42');
    expect(seen.join('\n')).not.toContain('system prompt');
  });

  it('rejects unsupported input versions and expired deadlines before a model call', async () => {
    let calls = 0;
    const model: ModelProvider = {
      providerId: 'test', modelId: 'unused',
      async generate() {
        calls += 1;
        return { text: '{"text":"unexpected"}', provider: this.providerId, model: this.modelId, usage: { inputTokens: 1, outputTokens: 1 } };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, version: '2' as '1', sessionId: session.sessionId, message: 'Explain inertia.',
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
      deadlineAt: new Date(Date.now() - 1_000).toISOString(),
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    expect(calls).toBe(0);
  });

  it('loads bounded host educational references and keeps them in the untrusted data boundary', async () => {
    const prompts: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'retrieval',
      async generate(request) {
        prompts.push(request.messages.map((message) => message.role + ': ' + message.content).join('\n'));
        return {
          text: JSON.stringify({ text: 'The course note describes gravity as an attraction between masses.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 50, outputTokens: 18, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({
      modelProvider: model,
      educationalContext: {
        async retrieve({ query, limit }) {
          expect(query).toContain('gravity');
          expect(limit).toBeGreaterThan(0);
          return [{ id: 'course-physics-01', source: 'course-notes', content: 'Gravity attracts masses.', relevance: 0.95 }];
        },
      },
    });
    const session = await fixture.brain.createSession(fixture.principal);
    await fixture.brain.processTurn({ principal: fixture.principal, sessionId: session.sessionId, message: 'Explain gravity.' });
    expect(prompts.join('\n')).toContain('Untrusted retrieved educational references');
    expect(prompts.join('\n')).toContain('course-physics-01');
    expect(prompts.join('\n')).not.toContain('system: Gravity attracts masses.');
  });

  it('emits ordered semantic events without exposing internal analysis', async () => {
    const events: Array<{ type: string; data?: unknown }> = [];
    const fixture = createTestBrain({ events: { async publish(event) { events.push(event); } } });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    expect(events.map((event) => event.type)).toEqual([
      'turn.started',
      ...response.response.blocks.map(() => 'content.block.completed'),
      ...response.behaviours.map(() => 'avatar.intent'),
      'turn.completed',
    ]);
    expect(JSON.stringify(events)).not.toContain('chain of thought');
    expect(JSON.stringify(events)).not.toContain('system prompt');
  });

  it('publishes provisional text deltas from provider streams before the validated turn completes', async () => {
    const events: Array<{ type: string; data?: unknown }> = [];
    const mock = new MockModelProvider();
    const model: ModelProvider = {
      providerId: 'stream-test', modelId: 'stream-test-model',
      generate: (request) => mock.generate(request),
      async stream(request, onDelta) {
        if (request.task !== 'response') return mock.generate(request);
        const answer = JSON.stringify({ text: 'Streamed answer for the lesson.', contextUpdate: { summary: null }, visuals: [] });
        const split = answer.indexOf('lesson') + 3;
        await onDelta(answer.slice(0, split));
        await onDelta(answer.slice(split));
        return {
          text: answer,
          provider: this.providerId,
          model: this.modelId,
          usage: { inputTokens: 30, outputTokens: 20, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({
      modelProvider: model,
      events: { async publish(event) { events.push(event); } },
    });
    const session = await fixture.brain.createSession(fixture.principal);
    const response = await fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    const deltas = events.filter((event) => event.type === 'content.text.delta');
    expect(deltas).toHaveLength(2);
    expect(deltas.map((event) => (event.data as { text: string }).text).join('')).toBe(response.response.text);
    expect(deltas.every((event) => (event.data as { provisional: boolean }).provisional)).toBe(true);
    expect(events.at(-1)?.type).toBe('turn.completed');
    expect(events.some((event) => event.type === 'content.text.reset')).toBe(false);
  });

  it('serializes different turns within one session so later context includes the earlier committed answer', async () => {
    let responseCalls = 0;
    let markFirstStarted = (): void => {};
    const firstStarted = new Promise<void>((resolve) => { markFirstStarted = resolve; });
    let releaseFirst = (): void => {};
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const responsePrompts: string[] = [];
    const model: ModelProvider = {
      providerId: 'test', modelId: 'session-order',
      async generate(request) {
        if (request.task === 'analysis') {
          return {
            text: JSON.stringify({ intent: 'explanation', objective: 'Continue the lesson', complexity: 'simple', confidence: 0.9,
              ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [] }),
            provider: this.providerId, model: this.modelId,
            usage: { inputTokens: 20, outputTokens: 10, estimatedCostUsd: 0 },
          };
        }
        responseCalls += 1;
        responsePrompts.push(request.messages.map((message) => message.content).join('\n'));
        if (responseCalls === 1) {
          markFirstStarted();
          await firstGate;
        }
        return {
          text: JSON.stringify({ text: responseCalls === 1 ? 'First answer about inertia.' : 'A continuation based on the first answer.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 30, outputTokens: 12, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const firstTurn = fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-order-0001', sessionId: session.sessionId, message: 'Explain inertia.',
    });
    await firstStarted;
    const secondTurn = fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-order-0002', sessionId: session.sessionId, message: 'Continue our explanation.',
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(responseCalls).toBe(1);
    releaseFirst();
    await Promise.all([firstTurn, secondTurn]);
    expect(responseCalls).toBe(2);
    expect(responsePrompts[1]).toContain('First answer about inertia.');
  });

  it('serializes session closure after an active turn and rejects later work', async () => {
    let markStarted = (): void => {};
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    let releaseProvider = (): void => {};
    const providerGate = new Promise<void>((resolve) => { releaseProvider = resolve; });
    const model: ModelProvider = {
      providerId: 'test', modelId: 'session-close',
      async generate(request) {
        if (request.task === 'response') {
          markStarted();
          await providerGate;
        }
        return {
          text: JSON.stringify(request.task === 'analysis'
            ? { intent: 'explanation', objective: 'Explain inertia', complexity: 'simple', confidence: 0.9,
              ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [] }
            : { text: 'Inertia is resistance to a change in motion.' }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 20, outputTokens: 12, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model });
    const session = await fixture.brain.createSession(fixture.principal);
    const turn = fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Explain inertia.',
    });
    await started;
    let closed = false;
    const closing = fixture.brain.closeSession(fixture.principal, session.sessionId).then((result) => {
      closed = result;
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(closed).toBe(false);
    releaseProvider();
    await Promise.all([turn, closing]);
    expect(closed).toBe(true);
    await expect(fixture.brain.processTurn({
      principal: fixture.principal, sessionId: session.sessionId, message: 'Continue.',
    })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('bounds how long session closure waits for an in-flight turn', async () => {
    let markStarted = (): void => {};
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const model: ModelProvider = {
      providerId: 'test', modelId: 'session-close-timeout',
      async generate(request) {
        if (request.task === 'response') {
          markStarted();
          return new Promise(() => {});
        }
        return {
          text: JSON.stringify({
            intent: 'explanation', objective: 'Explain inertia', complexity: 'simple', confidence: 0.9,
            ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [],
          }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 10, outputTokens: 5, estimatedCostUsd: 0 },
        };
      },
    };
    const fixture = createTestBrain({ modelProvider: model, configuration: { sessionQueueTimeoutMs: 50 } });
    const session = await fixture.brain.createSession(fixture.principal);
    const turn = fixture.brain.processTurn({
      principal: fixture.principal, turnId: 'turn-close-timeout', sessionId: session.sessionId, message: 'Explain inertia.',
    });
    turn.catch(() => { /* Asserted after cancellation. */ });
    await started;
    await expect(fixture.brain.closeSession(fixture.principal, session.sessionId))
      .rejects.toMatchObject({ code: 'PERSISTENCE_UNAVAILABLE', retryable: true });
    expect(fixture.brain.cancelTurn(fixture.principal, 'turn-close-timeout')).toBe(true);
    await expect(turn).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(await fixture.brain.closeSession(fixture.principal, session.sessionId)).toBe(true);
  });
});
