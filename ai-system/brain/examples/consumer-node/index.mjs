import { createBrain, MemoryRepositories, MockModelProvider } from '@nerdlyy/brain';

const repositories = new MemoryRepositories();
const brain = createBrain({
  modelProvider: new MockModelProvider(),
  repositories: {
    sessions: repositories,
    messages: repositories,
    memory: repositories,
    turns: repositories,
  },
  configuration: {
    modelGateway: {
      timeoutMs: 20_000,
      maxInputTokens: 12_000,
      maxOutputTokens: 1_200,
      maxCostUsd: 0,
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
      maxRetries: 1,
    },
    contextMessageLimit: 12,
    learnerMemoryLimit: 16,
  },
});

const principal = { applicationId: 'node-consumer', tenantId: 'demo', userId: 'learner-1', roles: ['learner'] };
const session = await brain.createSession(principal);
const answer = await brain.processTurn({
  principal,
  sessionId: session.sessionId,
  message: 'Explain projectile motion in simple terms.',
});
globalThis.console.log(answer.response.text);
