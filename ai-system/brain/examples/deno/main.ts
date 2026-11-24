import { createBrain, MemoryRepositories, MockModelProvider } from '@nerdlyy/brain';

const repositories = new MemoryRepositories();
const brain = createBrain({
  modelProvider: new MockModelProvider(),
  repositories: { sessions: repositories, messages: repositories, memory: repositories, turns: repositories },
  configuration: {
    modelGateway: {
      timeoutMs: 5_000,
      maxInputTokens: 8_000,
      maxOutputTokens: 800,
      maxCostUsd: 0,
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
      maxRetries: 0,
    },
  },
});

const principal = { applicationId: 'deno-example', tenantId: 'local', userId: 'learner', roles: [] };
const session = await brain.createSession(principal);
const response = await brain.processTurn({ principal, sessionId: session.sessionId, message: 'Explain momentum.' });
globalThis.console.log(response.response.text);
