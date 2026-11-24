import { BrainError } from '../../../domain/errors.js';
import type { IdentityScope, SessionScope } from '../../../domain/identity.js';
import type {
  Clock,
  ConversationMessage,
  ConversationSession,
  EventPublisher,
  LearnerMemoryRepository,
  LearnerObservation,
  Logger,
  MessageRepository,
  SessionRepository,
  StoredTurn,
  TurnRepository,
} from '../../../ports/index.js';

function userKey(scope: IdentityScope): string {
  return JSON.stringify([scope.applicationId, scope.tenantId, scope.userId ?? null]);
}

function sessionKey(scope: SessionScope): string {
  return JSON.stringify([scope.applicationId, scope.tenantId, scope.userId ?? null, scope.sessionId]);
}

function assertUserScope(scope: IdentityScope): asserts scope is IdentityScope & { userId: string } {
  if (!scope.userId) throw new BrainError('FORBIDDEN', 'Verified user identity is required for learner memory.');
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new BrainError('REQUEST_CANCELLED', 'Repository operation was cancelled.', true);
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class MemoryRepositories implements SessionRepository, MessageRepository, LearnerMemoryRepository, TurnRepository {
  private readonly sessions = new Map<string, ConversationSession>();
  private readonly messages = new Map<string, ConversationMessage[]>();
  private readonly observations = new Map<string, LearnerObservation[]>();
  private readonly turns = new Map<string, StoredTurn>();

  async create(scope: SessionScope, session: ConversationSession): Promise<void> {
    const key = sessionKey(scope);
    if (this.sessions.has(key)) throw new BrainError('CONFLICT', 'Session already exists in this scope.');
    if (session.sessionId !== scope.sessionId || session.applicationId !== scope.applicationId
      || session.tenantId !== scope.tenantId || session.userId !== (scope.userId ?? null)) {
      throw new BrainError('FORBIDDEN', 'Session identity does not match its trusted scope.');
    }
    this.sessions.set(key, cloneJson(session));
    this.messages.set(key, []);
  }

  async getSession(scope: SessionScope, signal?: AbortSignal): Promise<ConversationSession | undefined> {
    assertNotAborted(signal);
    const session = this.sessions.get(sessionKey(scope));
    return session ? cloneJson(session) : undefined;
  }

  async close(scope: SessionScope, updatedAt: string): Promise<boolean> {
    const key = sessionKey(scope);
    const prior = this.sessions.get(key);
    if (!prior) return false;
    this.sessions.set(key, { ...prior, status: 'closed', updatedAt });
    return true;
  }

  async listMessages(scope: SessionScope, limit: number, signal?: AbortSignal): Promise<readonly ConversationMessage[]> {
    assertNotAborted(signal);
    const rows = this.messages.get(sessionKey(scope)) ?? [];
    const boundedLimit = Number.isFinite(limit) ? Math.max(0, Math.trunc(limit)) : 0;
    return cloneJson(boundedLimit === 0 ? [] : rows.slice(-boundedLimit));
  }

  async appendMessages(scope: SessionScope, messages: readonly ConversationMessage[]): Promise<void> {
    const key = sessionKey(scope);
    const rows = this.messages.get(key);
    if (!rows) throw new BrainError('NOT_FOUND', 'Session was not found in this scope.');
    rows.push(...cloneJson(messages));
    const prior = this.sessions.get(key);
    if (prior) this.sessions.set(key, { ...prior, updatedAt: messages.at(-1)?.createdAt ?? prior.updatedAt });
  }

  async listObservations(scope: IdentityScope, limit: number, signal?: AbortSignal): Promise<readonly LearnerObservation[]> {
    assertNotAborted(signal);
    if (!scope.userId) return [];
    const boundedLimit = Number.isFinite(limit) ? Math.max(0, Math.trunc(limit)) : 0;
    return (this.observations.get(userKey(scope)) ?? [])
      .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, boundedLimit)
      .map((item) => cloneJson(item));
  }

  async addObservation(scope: IdentityScope, observation: LearnerObservation): Promise<void> {
    assertUserScope(scope);
    const key = userKey(scope);
    const rows = this.observations.get(key) ?? [];
    const index = rows.findIndex((item) => item.observationId === observation.observationId);
    const storedObservation = cloneJson(observation);
    if (index === -1) rows.push(storedObservation);
    else rows[index] = storedObservation;
    this.observations.set(key, rows);
  }

  async deleteObservation(scope: IdentityScope, observationId: string): Promise<boolean> {
    if (!scope.userId) return false;
    const key = userKey(scope);
    const rows = this.observations.get(key) ?? [];
    const next = rows.filter((item) => item.observationId !== observationId);
    this.observations.set(key, next);
    return next.length !== rows.length;
  }

  async commitTurn(scope: SessionScope, turn: StoredTurn, messages: readonly ConversationMessage[], signal?: AbortSignal): Promise<void> {
    assertNotAborted(signal);
    const key = sessionKey(scope);
    const rows = this.messages.get(key);
    if (!rows) throw new BrainError('NOT_FOUND', 'Session was not found in this scope.');
    const turnKey = JSON.stringify([userKey(scope), turn.turnId]);
    if (this.turns.has(turnKey)) throw new BrainError('CONFLICT', 'Turn ID already exists in this scope.');
    if (turn.sessionId !== scope.sessionId || turn.response.sessionId !== scope.sessionId
      || turn.response.turnId !== turn.turnId || turn.response.requestId !== turn.requestId
      || messages.some((message) => message.requestId !== turn.requestId)) {
      throw new BrainError('FORBIDDEN', 'Turn data does not match its trusted session scope.');
    }
    const prior = this.sessions.get(key);
    if (!prior || prior.status !== 'active') throw new BrainError('CONFLICT', 'Session is not active.');
    const storedMessages = cloneJson(messages);
    const storedTurn = cloneJson(turn);
    rows.push(...storedMessages);
    this.sessions.set(key, { ...prior, updatedAt: messages.at(-1)?.createdAt ?? prior.updatedAt });
    this.turns.set(turnKey, storedTurn);
  }

  async getTurn(scope: IdentityScope, turnId: string, signal?: AbortSignal): Promise<StoredTurn | undefined> {
    assertNotAborted(signal);
    const turn = this.turns.get(JSON.stringify([userKey(scope), turnId]));
    return turn ? cloneJson(turn) : undefined;
  }
}

export class SystemClock implements Clock {
  now(): Date { return new Date(); }
}

export class NullLogger implements Logger {
  debug(): void {}
  info(): void {}
  warn(): void {}
  error(): void {}
}

export class NullEventPublisher implements EventPublisher {
  async publish(): Promise<void> {}
}

export type MemoryRepositoryPorts = {
  readonly sessions: MemoryRepositories;
  readonly messages: MemoryRepositories;
  readonly memory: MemoryRepositories;
  readonly turns: MemoryRepositories;
};

export function createMemoryRepositories(): MemoryRepositoryPorts {
  const repositories = new MemoryRepositories();
  return { sessions: repositories, messages: repositories, memory: repositories, turns: repositories };
}
