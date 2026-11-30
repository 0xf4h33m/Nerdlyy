import type { BrainResponse, CapabilityRequest, ResponseBlock, BehaviourIntent } from '../contracts/index.js';
import type { TSchema } from 'typebox';
import type { IdentityScope, SessionScope } from '../domain/identity.js';
import type { BrainErrorCode } from '../domain/errors.js';

export interface Clock {
  now(): Date;
}

export interface Logger {
  debug(fields: Record<string, unknown>, message: string): void;
  info(fields: Record<string, unknown>, message: string): void;
  warn(fields: Record<string, unknown>, message: string): void;
  error(fields: Record<string, unknown>, message: string): void;
}

export interface ProviderMessage {
  readonly role: 'system' | 'user' | 'assistant';
  readonly content: string;
}

export interface ModelRequest {
  readonly messages: readonly ProviderMessage[];
  readonly maxOutputTokens: number;
  readonly responseSchema: TSchema;
  readonly task: 'analysis' | 'response';
  readonly reasoningDepth: 'fast' | 'balanced' | 'deep';
  readonly signal: AbortSignal;
}

export interface ModelUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly estimatedCostUsd?: number;
}

export interface ModelResult {
  readonly text: string;
  readonly usage: ModelUsage;
  readonly provider: string;
  readonly model: string;
}

export interface ModelProvider {
  readonly providerId: string;
  readonly modelId: string;
  generate(request: ModelRequest): Promise<ModelResult>;
  /** Optional incremental output. Deltas are untrusted until ModelGateway validates the completed JSON. */
  stream?(request: ModelRequest, onDelta: (text: string) => void | Promise<void>): Promise<ModelResult>;
  /** Some providers/models cannot combine their available JSON mode with streaming. */
  supportsStreaming?(request: ModelRequest): boolean;
}

export interface ModelProviderRouter {
  select(input: {
    readonly task: ModelRequest['task'];
    readonly reasoningDepth: ModelRequest['reasoningDepth'];
    readonly maxOutputTokens: number;
  }): readonly ModelProvider[];
}

export interface ConversationSession {
  readonly sessionId: string;
  readonly applicationId: string;
  readonly tenantId: string;
  readonly userId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly status: 'active' | 'closed';
}

export interface ConversationMessage {
  readonly messageId: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly createdAt: string;
  readonly requestId: string;
}

export type MemoryCategory = 'user_profile' | 'knowledge' | 'project_goal' | 'conversation';
export type MemoryScopeType = 'user' | 'project' | 'conversation' | 'product';

export interface LearnerObservation {
  readonly observationId: string;
  readonly kind: string;
  readonly value: unknown;
  readonly status: 'verified' | 'inferred';
  readonly source: string;
  readonly confidence: number;
  readonly createdAt: string;
  readonly expiresAt: string | null;
  readonly category?: MemoryCategory;
  readonly scopeType?: MemoryScopeType;
  readonly scopeId?: string | null;
  readonly origin?: 'explicit' | 'inferred' | 'system';
  readonly updatedAt?: string;
}

export interface EducationalContextItem {
  readonly id: string;
  readonly content: string;
  readonly source: string;
  readonly relevance?: number;
}

export interface EducationalContextProvider {
  retrieve(input: {
    readonly scope: SessionScope;
    readonly query: string;
    readonly limit: number;
    readonly signal?: AbortSignal;
  }): Promise<readonly EducationalContextItem[]>;
}

export interface StoredTurn {
  readonly turnId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly response: BrainResponse;
  readonly createdAt: string;
}

export interface SessionRepository {
  create(scope: SessionScope, session: ConversationSession): Promise<void>;
  getSession(scope: SessionScope, signal?: AbortSignal): Promise<ConversationSession | undefined>;
  close(scope: SessionScope, updatedAt: string): Promise<boolean>;
}

export interface MessageRepository {
  listMessages(scope: SessionScope, limit: number, signal?: AbortSignal): Promise<readonly ConversationMessage[]>;
  appendMessages(scope: SessionScope, messages: readonly ConversationMessage[]): Promise<void>;
}

export interface LearnerMemoryRepository {
  listObservations(scope: IdentityScope, limit: number, signal?: AbortSignal): Promise<readonly LearnerObservation[]>;
  addObservation(scope: IdentityScope, observation: LearnerObservation): Promise<void>;
  deleteObservation(scope: IdentityScope, observationId: string): Promise<boolean>;
}

export interface TurnRepository {
  /** Atomically persists a turn and its messages; an aborted signal must roll the transaction back. */
  commitTurn(scope: SessionScope, turn: StoredTurn, messages: readonly ConversationMessage[], signal?: AbortSignal): Promise<void>;
  getTurn(scope: IdentityScope, turnId: string, signal?: AbortSignal): Promise<StoredTurn | undefined>;
}

export interface CapabilityRegistry {
  list(): readonly string[];
  allows(name: string): boolean;
}

export interface BrainEventBase {
  readonly requestId: string;
  readonly applicationId: string;
  readonly tenantId: string;
  readonly occurredAt: string;
  readonly turnId: string;
  readonly sessionId: string;
}

/**
 * Semantic event union. It carries renderer-safe, learner-facing output and
 * lifecycle metadata, never hidden reasoning, raw prompts, or credentials.
 */
export type BrainEvent =
  | (BrainEventBase & { readonly type: 'turn.started' })
  | (BrainEventBase & {
    readonly type: 'content.block.completed';
    readonly data: { readonly index: number; readonly block: ResponseBlock };
  })
  | (BrainEventBase & {
    readonly type: 'content.text.delta';
    readonly data: { readonly sequence: number; readonly text: string; readonly provisional: true };
  })
  | (BrainEventBase & {
    readonly type: 'content.text.reset';
    readonly data: { readonly afterSequence: number; readonly reason: 'provider-fallback' | 'invalid-output' | 'provider-failure' | 'turn-failed' };
  })
  | (BrainEventBase & {
    readonly type: 'capability.requested';
    readonly data: CapabilityRequest;
  })
  | (BrainEventBase & {
    readonly type: 'avatar.intent';
    readonly data: BehaviourIntent;
  })
  | (BrainEventBase & {
    readonly type: 'context.updated';
    readonly data: { readonly summary: string | null };
  })
  | (BrainEventBase & { readonly type: 'turn.completed' })
  | (BrainEventBase & {
    readonly type: 'turn.failed';
    readonly data: { readonly code: BrainErrorCode };
  })
  | (BrainEventBase & {
    readonly type: 'turn.cancelled';
    readonly data: { readonly code: 'REQUEST_CANCELLED' | 'PROVIDER_TIMEOUT' };
  });

export interface EventPublisher {
  publish(event: BrainEvent, signal?: AbortSignal): Promise<void>;
}

export interface RepositoryPorts {
  readonly sessions: SessionRepository;
  readonly messages: MessageRepository;
  readonly memory: LearnerMemoryRepository;
  readonly turns: TurnRepository;
}

export interface BrainPorts extends RepositoryPorts {
  readonly modelProvider: ModelProvider | ModelProviderRouter;
  readonly clock: Clock;
  readonly logger: Logger;
  readonly capabilities: CapabilityRegistry;
  readonly events: EventPublisher;
  readonly educationalContext?: EducationalContextProvider;
}

export interface ContextInput {
  readonly scope: SessionScope;
  readonly currentMessage: string;
  readonly recentMessages: readonly ConversationMessage[];
  readonly memories: readonly LearnerObservation[];
  readonly retrieved?: readonly EducationalContextItem[];
  readonly now?: Date;
  readonly memoryScope?: { readonly type: MemoryScopeType; readonly id: string };
}

export type CapabilityPlan = readonly CapabilityRequest[];
