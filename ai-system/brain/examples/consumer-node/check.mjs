import assert from 'node:assert/strict';
import { createBrain, MemoryRepositories, MockModelProvider } from '@nerdlyy/brain';

const repositories = new MemoryRepositories();
const brain = createBrain({
  modelProvider: new MockModelProvider(),
  repositories: { sessions: repositories, messages: repositories, memory: repositories, turns: repositories },
  configuration: {
    modelGateway: {
      timeoutMs: 2_000,
      maxInputTokens: 8_000,
      maxOutputTokens: 800,
      maxCostUsd: 0,
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
      maxRetries: 0,
    },
  },
});
const principal = { applicationId: 'consumer-check', tenantId: 'tenant-one', userId: 'student-one', roles: [] };
const session = await brain.createSession(principal);
const response = await brain.processTurn({ principal, sessionId: session.sessionId, message: 'Explain inertia.' });
assert.equal(response.sessionId, session.sessionId);
assert.match(response.response.text, /inertia/i);
assert.equal(brain.diagnostics().persistence, 'host-supplied');
globalThis.console.log('Installed package initialized and processed a turn directly in-process.');
