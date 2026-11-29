import { describe, expect, it } from 'vitest';
import {
  createBrain,
  createMemoryRepositories,
  MockModelProvider,
  StaticCapabilityRegistry,
} from '../src/index.js';

describe('public in-process API', () => {
  it('initializes with host dependencies and executes a turn without an HTTP boundary', async () => {
    const repositories = createMemoryRepositories();
    const brain = createBrain({
      modelProvider: new MockModelProvider(),
      repositories,
      capabilities: new StaticCapabilityRegistry(['show_graph']),
      configuration: {
        modelGateway: {
          timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
          maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
        },
      },
    });
    const principal = { applicationId: 'host-app', tenantId: 'org-one', userId: 'learner-one', roles: ['learner'] };
    const session = await brain.createSession(principal);
    const response = await brain.processTurn({
      principal, sessionId: session.sessionId, message: 'Explain projectile motion.',
    });
    expect(response.response.text).toContain('projectile motion');
    expect(response.decisionTrace.reasonCodes).toContain('pre-generation-board-scope-classification');
    expect(brain.diagnostics()).toMatchObject({ version: '0.5.0', capabilities: ['show_graph'], persistence: 'host-supplied' });
  });
});
