import { describe, expect, it } from 'vitest';
import { buildBrainResponse } from '../src/application/modules/safety.js';
import { MemoryRepositories } from '../src/adapters/storage/memory/index.js';
import type { IdentityScope, SessionScope } from '../src/domain/identity.js';
import type { ConversationMessage, ConversationSession, LearnerObservation, StoredTurn } from '../src/ports/index.js';

describe('host-injected in-memory repositories', () => {
  it('keeps messages, turns, and learner observations inside trusted scope', async () => {
    const repository = new MemoryRepositories();
    const scope: SessionScope = { applicationId: 'app-a', tenantId: 'tenant-a', userId: 'learner-a', sessionId: 'session-0001' };
    const identity: IdentityScope = {
      applicationId: scope.applicationId,
      tenantId: scope.tenantId,
      ...(scope.userId ? { userId: scope.userId } : {}),
    };
    const other: SessionScope = { ...scope, tenantId: 'tenant-b' };
    const now = '2026-11-23T00:00:00.000Z';
    const session: ConversationSession = {
      sessionId: scope.sessionId, applicationId: scope.applicationId, tenantId: scope.tenantId,
      userId: scope.userId ?? null, createdAt: now, updatedAt: now, status: 'active',
    };
    await repository.create(scope, session);
    await repository.create(other, { ...session, tenantId: other.tenantId });
    const messages: readonly ConversationMessage[] = [
      { messageId: 'message-user-0001', role: 'user', content: 'Explain gravity', createdAt: now, requestId: 'req-0001' },
      { messageId: 'message-assistant-1', role: 'assistant', content: 'Gravity attracts masses.', createdAt: now, requestId: 'req-0001' },
    ];
    const response = buildBrainResponse({
      requestId: 'req-0001', turnId: 'turn-0001', sessionId: scope.sessionId,
      text: 'Gravity attracts masses.', intent: 'explanation', strategy: 'direct-explanation',
      confidence: 0.9, capabilities: [], behaviours: [], summary: null, nextAction: 'continue',
      decisionTrace: {
        selectedAction: 'answer', confidence: 0.9, reasoningDepth: 'fast',
        reasonCodes: ['test'], factors: [{ factor: 'policy', outcome: 'supports' }], stages: ['response-generation'],
      },
    });
    const turn: StoredTurn = { turnId: 'turn-0001', sessionId: scope.sessionId, requestId: 'req-0001', response, createdAt: now };
    await repository.commitTurn(scope, turn, messages);
    await repository.addObservation(identity, {
      observationId: 'observation-0001', kind: 'preference', value: { style: 'examples' },
      status: 'verified', source: 'learner', confidence: 1, createdAt: now, expiresAt: null,
    });

    expect(await repository.listMessages(scope, 10)).toHaveLength(2);
    expect(await repository.listMessages(scope, 0)).toEqual([]);
    expect(await repository.listMessages(other, 10)).toEqual([]);
    expect(await repository.getTurn(identity, turn.turnId)).toMatchObject({ turnId: turn.turnId });
    expect(await repository.getTurn({ ...identity, tenantId: other.tenantId }, turn.turnId)).toBeUndefined();
    expect(await repository.listObservations(identity, 10)).toHaveLength(1);
    expect(await repository.listObservations({ ...identity, tenantId: other.tenantId }, 10)).toEqual([]);
  });

  it('rejects duplicate turns without partially appending messages', async () => {
    const repository = new MemoryRepositories();
    const scope: SessionScope = { applicationId: 'app-a', tenantId: 'tenant-a', userId: 'learner-a', sessionId: 'session-0002' };
    const now = '2026-11-23T00:00:00.000Z';
    await repository.create(scope, {
      sessionId: scope.sessionId, applicationId: scope.applicationId, tenantId: scope.tenantId,
      userId: scope.userId ?? null, createdAt: now, updatedAt: now, status: 'active',
    });
    const response = buildBrainResponse({
      requestId: 'req-0002', turnId: 'turn-0002', sessionId: scope.sessionId,
      text: 'Answer', intent: 'question', strategy: 'direct-explanation', confidence: 0.8,
      capabilities: [], behaviours: [], summary: null, nextAction: 'continue',
      decisionTrace: {
        selectedAction: 'answer', confidence: 0.8, reasoningDepth: 'fast',
        reasonCodes: ['test'], factors: [], stages: ['response-generation'],
      },
    });
    const turn: StoredTurn = { turnId: 'turn-0002', sessionId: scope.sessionId, requestId: 'req-0002', response, createdAt: now };
    await repository.commitTurn(scope, turn, [
      { messageId: 'message-first-0001', role: 'user', content: 'Question', createdAt: now, requestId: 'req-0002' },
    ]);
    await expect(repository.commitTurn(scope, turn, [
      { messageId: 'message-second-1', role: 'user', content: 'Duplicate', createdAt: now, requestId: 'req-0002' },
    ])).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await repository.listMessages(scope, 10)).toHaveLength(1);
  });

  it('does not overwrite an existing session when a duplicate ID is created', async () => {
    const repository = new MemoryRepositories();
    const scope: SessionScope = { applicationId: 'app-a', tenantId: 'tenant-a', userId: 'learner-a', sessionId: 'session-0004' };
    const now = '2026-11-23T00:00:00.000Z';
    const session: ConversationSession = {
      sessionId: scope.sessionId, applicationId: scope.applicationId, tenantId: scope.tenantId,
      userId: scope.userId ?? null, createdAt: now, updatedAt: now, status: 'active',
    };
    await repository.create(scope, session);
    await repository.appendMessages(scope, [
      { messageId: 'message-kept-0001', role: 'user', content: 'Keep this', createdAt: now, requestId: 'req-kept-0001' },
    ]);
    await expect(repository.create(scope, session)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await repository.listMessages(scope, 10)).toHaveLength(1);
  });

  it('does not expose mutable stored sessions, observations, or turns by reference', async () => {
    const repository = new MemoryRepositories();
    const scope: SessionScope = { applicationId: 'app-a', tenantId: 'tenant-a', userId: 'learner-a', sessionId: 'session-0003' };
    const identity: IdentityScope = { applicationId: scope.applicationId, tenantId: scope.tenantId, userId: 'learner-a' };
    const now = '2026-11-23T00:00:00.000Z';
    const session: ConversationSession = {
      sessionId: scope.sessionId, applicationId: scope.applicationId, tenantId: scope.tenantId,
      userId: scope.userId ?? null, createdAt: now, updatedAt: now, status: 'active',
    };
    await repository.create(scope, session);
    const sessionCopy = await repository.getSession(scope);
    if (sessionCopy) Object.assign(sessionCopy, { status: 'closed' });
    expect(await repository.getSession(scope)).toMatchObject({ status: 'active' });

    const observation: LearnerObservation = {
      observationId: 'observation-copy-01', kind: 'preference', value: { style: 'examples' },
      status: 'verified', source: 'host', confidence: 1, createdAt: now, expiresAt: null,
    };
    await repository.addObservation(identity, observation);
    (observation.value as { style: string }).style = 'mutated outside';
    const observations = await repository.listObservations(identity, 10);
    (observations[0]?.value as { style: string }).style = 'mutated after read';
    expect((await repository.listObservations(identity, 10))[0]?.value).toEqual({ style: 'examples' });
  });
});
