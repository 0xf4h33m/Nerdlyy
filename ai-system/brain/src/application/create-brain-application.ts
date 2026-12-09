import {
  CreateSessionRequestSchema,
  IntentKindSchema,
  IntentAnalysisSchema,
  StrategySchema,
  TeachingTurnRequestSchema,
  type BrainResponse,
  type CreateSessionRequest,
  type DecisionTrace,
  type IntentAnalysis,
  type MemoryCandidate,
  type TeachingTurnRequest,
} from '../contracts/index.js';
import { Value } from 'typebox/value';
import { assertTrustedPrincipal, sessionScope, toIdentityScope, type Principal } from '../domain/identity.js';
import { BrainError, asBrainError } from '../domain/errors.js';
import type { BrainEvent, BrainPorts, ConversationMessage, ConversationSession, LearnerObservation, Logger, StoredTurn } from '../ports/index.js';
import { ModelGateway, type ModelGatewayOptions } from './model-gateway.js';
import { planBehaviour } from './modules/behaviour-planner.js';
import { planCapabilities } from './modules/capability-planner.js';
import { composeAnalysisPrompt } from './modules/analysis-prompt.js';
import { selectContext } from './modules/context.js';
import { makeDecision, resolvedIntentKind } from './modules/decision.js';
import { understandIntent } from './modules/intent.js';
import { composePrompt } from './modules/prompt-composer.js';
import { inferLearnerLevel, selectLearnerMemory } from './modules/memory.js';
import { resolveUserPreferences, sanitizeTemporaryPreferences } from './modules/personalization.js';
import { planReasoning } from './modules/reasoning-plan.js';
import { buildBrainResponse } from './modules/safety.js';
import { chooseTeachingStrategy, type TeachingProfile } from './modules/strategy.js';

export interface BrainApplicationOptions {
  readonly modelGateway: ModelGatewayOptions;
  readonly turnTimeoutMs?: number;
  readonly profile?: TeachingProfile;
  readonly maxMessageChars?: number;
  readonly contextMessageLimit?: number;
  readonly learnerMemoryLimit?: number;
  readonly sessionQueueTimeoutMs?: number;
}

export interface CreateSessionInput extends CreateSessionRequest {
  readonly requestId?: string;
}

export interface TeachingTurnCommand extends TeachingTurnRequest {
  readonly requestId?: string;
  readonly signal?: AbortSignal;
  /** Trusted server-side instruction appended to the system prompt; never accepted from TeachingTurnRequest. */
  readonly systemPrompt?: string;
  /** Trusted host-provided context scope; never accepted from browser request bodies. */
  readonly memoryScope?: { readonly type: 'project' | 'product' | 'conversation'; readonly id: string; readonly label?: string };
  /** Trusted host-provided product key used to select context-specific preferences. */
  readonly productContext?: string;
}

export interface ProcessTurnInput extends TeachingTurnCommand {
  readonly principal: Principal;
}

export interface BrainApplication {
  createSession(principal: Principal, input?: CreateSessionInput): Promise<ConversationSession>;
  processTurn(input: ProcessTurnInput): Promise<BrainResponse>;
  getTurn(principal: Principal, turnId: string): Promise<StoredTurn | undefined>;
  cancelTurn(principal: Principal, turnId: string): boolean;
  closeSession(principal: Principal, sessionId: string): Promise<boolean>;
  capabilities(): readonly string[];
  saveLearnerObservation(principal: Principal, observation: LearnerObservation): Promise<void>;
  listLearnerObservations(principal: Principal, limit?: number): Promise<readonly LearnerObservation[]>;
  deleteLearnerObservation(principal: Principal, observationId: string): Promise<boolean>;
  diagnostics(): { readonly version: string; readonly capabilities: readonly string[]; readonly persistence: 'host-supplied' };
}

export const BRAIN_VERSION = '0.5.0';

function randomId(prefix: string): string {
  return `${prefix}_${globalThis.crypto.randomUUID()}`;
}

function makeRequestId(requestId?: string): string {
  if (requestId !== undefined) {
    if (typeof requestId === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(requestId)) return requestId;
    throw new BrainError('INVALID_REQUEST', 'Request ID has an invalid format.');
  }
  return randomId('req');
}

function logSafely(logger: Logger, level: 'info' | 'warn', fields: Record<string, unknown>, message: string): void {
  try { logger[level](fields, message); } catch { /* Logging must not change turn or session outcomes. */ }
}

async function publishSafely(ports: BrainPorts, event: BrainEvent, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return;
  const publisherDeadline = AbortSignal.timeout(1_000);
  const publishSignal = signal ? AbortSignal.any([signal, publisherDeadline]) : publisherDeadline;
  try {
    await awaitWithAbort(ports.events.publish(event, publishSignal), publishSignal, () => signal?.aborted ?? false);
  } catch {
    logSafely(ports.logger, 'warn', { requestId: event.requestId, eventType: event.type }, 'event.publish_failed');
  }
}

function persistenceError(error: unknown, message: string): BrainError {
  return error instanceof BrainError ? error : new BrainError('PERSISTENCE_UNAVAILABLE', message, false, {
    cause: error instanceof Error ? error : undefined,
  });
}

function awaitWithAbort<T>(operation: Promise<T>, signal: AbortSignal, isCancelled: () => boolean): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const abortError = (): BrainError => new BrainError(
      isCancelled() ? 'REQUEST_CANCELLED' : 'PROVIDER_TIMEOUT',
      'The turn was cancelled or exceeded its deadline.',
      true,
    );
    const cleanup = (): void => signal.removeEventListener('abort', onAbort);
    const onAbort = (): void => {
      cleanup();
      reject(abortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    operation.then(
      (value) => { cleanup(); resolve(value); },
      (error: unknown) => { cleanup(); reject(signal.aborted ? abortError() : error); },
    );
    if (signal.aborted) onAbort();
  });
}

function acquireSessionQueue(
  queues: Map<string, Promise<void>>,
  key: string,
  signal: AbortSignal,
  isCancelled: () => boolean,
): Promise<() => void> {
  const previous = queues.get(key) ?? Promise.resolve();
  let releaseCurrent = (): void => {};
  const current = new Promise<void>((resolve) => { releaseCurrent = resolve; });
  const tail = previous.catch(() => {}).then(() => current);
  queues.set(key, tail);
  const release = (): void => {
    releaseCurrent();
    void tail.then(() => {
      if (queues.get(key) === tail) queues.delete(key);
    });
  };
  return awaitWithAbort(previous.catch(() => {}), signal, isCancelled)
    .then(() => release)
    .catch((error: unknown) => {
      release();
      throw error;
    });
}

function userId(principal: Principal): string | null {
  return principal.userId ?? null;
}

function registryKey(principal: Principal, turnId: string): string {
  return JSON.stringify([principal.applicationId, principal.tenantId, principal.userId ?? null, turnId]);
}

function clarificationText(intent: string): string {
  switch (intent) {
    case 'problem-solving': return 'What values or conditions should I use for the problem?';
    case 'visual-request': return 'Which relationship or part of the topic should the visual focus on?';
    case 'continuation': return 'What part would you like to continue from?';
    default: return 'Which part or learning goal should I focus on first?';
  }
}

function decisionTrace(input: {
  readonly action: DecisionTrace['selectedAction'];
  readonly confidence: number;
  readonly depth: DecisionTrace['reasoningDepth'];
  readonly reasons: readonly string[];
  readonly factors: DecisionTrace['factors'];
  readonly stages: readonly DecisionTrace['stages'][number][];
}): DecisionTrace {
  return {
    selectedAction: input.action,
    confidence: input.confidence,
    reasoningDepth: input.depth,
    reasonCodes: [...new Set(input.reasons)].slice(0, 12),
    factors: input.factors.slice(0, 12),
    stages: [...new Set(input.stages)].slice(0, 8),
  };
}

const GENERAL_LESSON_RECOVERY = 'I’m having a little trouble preparing that explanation right now. Please try again in a moment.';
const GENERAL_LESSON_RECOVERY_ZH = '我这边准备讲解时遇到了一点小问题，请稍后再试一次。';
const BUDGET_RECOVERY_ZH = '要一次讲完这些内容确实太多了。我们先从一个部分开始吧——你想先从哪里讲起？';
const INVALID_OUTPUT_RECOVERY_ZH = '我刚才没能整理出清楚的讲解。请换个方式再问一次。';
const FINISH_RECOVERY_ZH = '好的，我们先停在这里。准备好了随时告诉我，我们继续。';

/** Degraded-turn copy follows the learner's language: Chinese (Han script)
    gets localized fallbacks; other languages keep the English defaults. */
function detectFallbackLanguage(message: string): 'en' | 'zh' {
  return /[\u3400-\u9FFF\uF900-\uFAFF]/u.test(message) ? 'zh' : 'en';
}

function fallbackFor(error: BrainError, language: 'en' | 'zh' = 'en'): string | undefined {
  if (language === 'zh') {
    if ([
      'PROVIDER_UNAVAILABLE',
      'PROVIDER_AUTH_FAILED',
      'PROVIDER_MODEL_NOT_FOUND',
      'PROVIDER_REQUEST_REJECTED',
      'PROVIDER_TIMEOUT',
      'RATE_LIMITED',
      'CONTEXT_UNAVAILABLE',
      'MEMORY_UNAVAILABLE',
    ].includes(error.code)) {
      return GENERAL_LESSON_RECOVERY_ZH;
    }
    if (error.code === 'BUDGET_EXCEEDED') return BUDGET_RECOVERY_ZH;
    if (error.code === 'INVALID_MODEL_OUTPUT') return INVALID_OUTPUT_RECOVERY_ZH;
    return undefined;
  }
  if ([
    'PROVIDER_UNAVAILABLE',
    'PROVIDER_AUTH_FAILED',
    'PROVIDER_MODEL_NOT_FOUND',
    'PROVIDER_REQUEST_REJECTED',
    'PROVIDER_TIMEOUT',
    'RATE_LIMITED',
    'CONTEXT_UNAVAILABLE',
    'MEMORY_UNAVAILABLE',
  ].includes(error.code)) {
    return GENERAL_LESSON_RECOVERY;
  }
  if (error.code === 'BUDGET_EXCEEDED') {
    return 'That is a lot to cover at once. Let’s take it one part at a time—what should we start with?';
  }
  if (error.code === 'INVALID_MODEL_OUTPUT') {
    return 'I couldn’t put together a clear explanation just now. Please try asking that another way.';
  }
  return undefined;
}

export function createBrainApplication(ports: BrainPorts, options: BrainApplicationOptions): BrainApplication {
  const gateway = new ModelGateway(ports.modelProvider, options.modelGateway);
  const profile = options.profile ?? { id: 'default' };
  const maxMessageChars = options.maxMessageChars ?? 12_000;
  const contextMessageLimit = options.contextMessageLimit ?? 12;
  const learnerMemoryLimit = options.learnerMemoryLimit ?? 16;
  const sessionQueueTimeoutMs = options.sessionQueueTimeoutMs ?? 15_000;
  if ((options.turnTimeoutMs !== undefined && (!Number.isSafeInteger(options.turnTimeoutMs)
      || options.turnTimeoutMs < 1 || options.turnTimeoutMs > 2_147_483_647))
    || !Number.isSafeInteger(maxMessageChars) || maxMessageChars < 1 || maxMessageChars > 12_000
    || !Number.isSafeInteger(contextMessageLimit) || contextMessageLimit < 0 || contextMessageLimit > 100
    || !Number.isSafeInteger(learnerMemoryLimit) || learnerMemoryLimit < 0 || learnerMemoryLimit > 100
    || !Number.isSafeInteger(sessionQueueTimeoutMs) || sessionQueueTimeoutMs < 1 || sessionQueueTimeoutMs > 2_147_483_647
    || typeof profile.id !== 'string' || !profile.id.trim() || profile.id.length > 100) {
    throw new TypeError('Brain application limits and teaching profile ID are invalid.');
  }
  if (profile.responseStyle !== undefined && (typeof profile.responseStyle !== 'string' || profile.responseStyle.length > 80)) {
    throw new TypeError('Teaching profile response style is invalid.');
  }
  for (const [intent, strategy] of Object.entries(profile.strategyOverrides ?? {})) {
    if (!Value.Check(IntentKindSchema, intent) || !Value.Check(StrategySchema, strategy)) {
      throw new TypeError('Teaching profile strategy override is invalid.');
    }
  }
  for (const [strategy, weight] of Object.entries(profile.strategyWeights ?? {})) {
    if (!Value.Check(StrategySchema, strategy) || typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0 || weight > 1) {
      throw new TypeError('Teaching profile strategy weight is invalid.');
    }
  }
  const activeTurns = new Map<string, AbortController>();
  const sessionQueues = new Map<string, Promise<void>>();

  async function createSession(principal: Principal, input: CreateSessionInput = {}): Promise<ConversationSession> {
    assertTrustedPrincipal(principal);
    if (!input || typeof input !== 'object') throw new BrainError('INVALID_REQUEST', 'Session options are invalid.');
    const requestId = makeRequestId(input.requestId);
    const sessionRequest = input.sessionId === undefined ? {} : { sessionId: input.sessionId };
    if (!Value.Check(CreateSessionRequestSchema, sessionRequest)) {
      throw new BrainError('INVALID_REQUEST', 'Session ID has an invalid format.');
    }
    const now = ports.clock.now().toISOString();
    const sessionId = input.sessionId ?? randomId('ses');
    if (!/^[A-Za-z0-9._:-]{8,128}$/.test(sessionId)) throw new BrainError('INVALID_REQUEST', 'Session ID has an invalid format.');
    const scope = sessionScope(principal, sessionId);
    const session: ConversationSession = {
      sessionId,
      applicationId: principal.applicationId,
      tenantId: principal.tenantId,
      userId: userId(principal),
      createdAt: now,
      updatedAt: now,
      status: 'active',
    };
    try {
      await ports.sessions.create(scope, session);
    } catch (error) {
      throw persistenceError(error, 'The session could not be created.');
    }
    logSafely(ports.logger, 'info', { requestId, sessionId, applicationId: principal.applicationId, tenantId: principal.tenantId }, 'session.created');
    return session;
  }

  async function processTeachingTurn(principal: Principal, command: TeachingTurnCommand): Promise<BrainResponse> {
    assertTrustedPrincipal(principal);
    if (!command || typeof command !== 'object') throw new BrainError('INVALID_REQUEST', 'Turn request is invalid.');
    if (command.systemPrompt !== undefined && (typeof command.systemPrompt !== 'string' || command.systemPrompt.length > 20_000)) {
      throw new BrainError('INVALID_REQUEST', 'Trusted teaching instructions are invalid.');
    }
    const request = {
      ...(command.version !== undefined ? { version: command.version } : {}),
      ...(command.requestId !== undefined ? { requestId: command.requestId } : {}),
      ...(command.turnId !== undefined ? { turnId: command.turnId } : {}),
      sessionId: command.sessionId,
      message: command.message,
      ...(command.content !== undefined ? { content: command.content } : {}),
      ...(command.locale !== undefined ? { locale: command.locale } : {}),
      ...(command.preferences !== undefined ? { preferences: command.preferences } : {}),
      ...(command.deadlineAt !== undefined ? { deadlineAt: command.deadlineAt } : {}),
    };
    if (!Value.Check(TeachingTurnRequestSchema, request)
      || (request.version !== undefined && request.version !== '1')
      || !request.message.trim()) {
      throw new BrainError('INVALID_REQUEST', 'Turn request is invalid or exceeds the configured message limit.');
    }
    const contentText = (request.content ?? []).map((part) => part.type === 'text'
      ? part.text
      : '[Unprocessed ' + part.mediaType + ' reference: ' + part.referenceId + '. No media processor is attached to this Brain.]');
    const message = [request.message.trim(), ...contentText].filter(Boolean).join('\n');
    if (message.length > maxMessageChars) {
      throw new BrainError('INVALID_REQUEST', 'Turn request is invalid or exceeds the configured message limit.');
    }
    const requestId = makeRequestId(request.requestId);
    if (command.memoryScope !== undefined && (!command.memoryScope || typeof command.memoryScope !== 'object'
      || !['project', 'product', 'conversation'].includes(command.memoryScope.type)
      || typeof command.memoryScope.id !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(command.memoryScope.id)
      || (command.memoryScope.label !== undefined && (typeof command.memoryScope.label !== 'string' || command.memoryScope.label.length > 120)))) {
      throw new BrainError('INVALID_REQUEST', 'Memory context scope is invalid.');
    }
    if (command.productContext !== undefined && (typeof command.productContext !== 'string' || !/^[a-z0-9_-]{1,40}$/i.test(command.productContext))) {
      throw new BrainError('INVALID_REQUEST', 'Product context is invalid.');
    }
    if (command.signal !== undefined && (!command.signal
      || typeof command.signal.aborted !== 'boolean'
      || typeof command.signal.addEventListener !== 'function'
      || typeof command.signal.removeEventListener !== 'function')) {
      throw new BrainError('INVALID_REQUEST', 'Turn cancellation signal is invalid.');
    }
    const turnId = command.turnId ?? randomId('turn');
    const deadlineAt = request.deadlineAt === undefined ? undefined : Date.parse(request.deadlineAt);
    if (deadlineAt !== undefined && (!Number.isFinite(deadlineAt) || deadlineAt <= Date.now())) {
      throw new BrainError('INVALID_REQUEST', 'Turn deadline must be a valid future timestamp.');
    }
    const configuredTurnTimeoutMs = options.turnTimeoutMs ?? options.modelGateway.timeoutMs;
    const remainingDeadlineMs = deadlineAt === undefined ? configuredTurnTimeoutMs : deadlineAt - Date.now();
    const turnTimeoutMs = Math.max(1, Math.min(configuredTurnTimeoutMs, remainingDeadlineMs));
    const activeKey = registryKey(principal, turnId);
    if (activeTurns.has(activeKey)) {
      throw new BrainError('CONFLICT', 'Turn ID already exists in this scope.');
    }
    const controller = new AbortController();
    activeTurns.set(activeKey, controller);
    const abortFromCaller = (): void => controller.abort(command.signal?.reason);
    let turnDeadline = AbortSignal.timeout(turnTimeoutMs);
    let turnSignal = AbortSignal.any([controller.signal, turnDeadline]);
    const startedAt = globalThis.performance.now();
    let textDeltaSequence = 0;
    let hasProvisionalText = false;
    // Delta publishes are queued on a chain instead of awaited inside the
    // provider stream loop: awaiting each one serialized the visible stream
    // behind a publisher call capped at 1 s per delta.
    let deltaPublishChain: Promise<void> = Promise.resolve();
    const ensureTurnActive = (): void => {
      if (!turnSignal.aborted) return;
      const cancelled = command.signal?.aborted === true || controller.signal.aborted;
      throw new BrainError(cancelled ? 'REQUEST_CANCELLED' : 'PROVIDER_TIMEOUT', 'The turn was cancelled or exceeded its deadline.', true);
    };
    const isCancelled = (): boolean => command.signal?.aborted === true || controller.signal.aborted;
    const degradeOptionalDependency = <T>(
      error: unknown,
      dependency: 'conversation-history' | 'learner-memory' | 'educational-references',
      code: 'CONTEXT_UNAVAILABLE' | 'MEMORY_UNAVAILABLE',
      fallback: T,
    ): T => {
      if (turnSignal.aborted) throw error;
      const normalized = error instanceof BrainError
        ? error
        : new BrainError(code, 'An optional learning context source is unavailable.', false, {
          cause: error instanceof Error ? error : undefined,
        });
      logSafely(ports.logger, 'warn', {
        requestId, turnId, dependency, code: normalized.code,
        causeName: error instanceof Error ? error.name : undefined,
      }, 'turn.optional_dependency_degraded');
      return fallback;
    };
    const scope = sessionScope(principal, command.sessionId);
    const sessionQueueKey = JSON.stringify([
      principal.applicationId, principal.tenantId, principal.userId ?? null, command.sessionId,
    ]);
    let releaseSession: (() => void) | undefined;
    try {
      command.signal?.addEventListener('abort', abortFromCaller, { once: true });
      if (command.signal?.aborted) abortFromCaller();
      ensureTurnActive();
      const eventBase = {
        requestId,
        turnId,
        sessionId: command.sessionId,
        applicationId: principal.applicationId,
        tenantId: principal.tenantId,
        occurredAt: ports.clock.now().toISOString(),
      };
      await publishSafely(ports, { ...eventBase, type: 'turn.started' }, turnSignal);
      releaseSession = await acquireSessionQueue(sessionQueues, sessionQueueKey, turnSignal, isCancelled);
      // Stage reservation: the session-queue wait can consume most of the shared
      // turn deadline, leaving the model stages seconds or less. Re-arm the
      // deadline from here — bounded by the configured turn timeout — with a
      // reserved minimum slice for the analysis + response stages.
      const queuedMs = globalThis.performance.now() - startedAt;
      // performance.now() is fractional. AbortSignal.timeout() follows Node's
      // integer-millisecond timer contract, so floor the computed remainder
      // before passing it to the runtime (otherwise every ordinary turn can
      // fail with ERR_OUT_OF_RANGE before the model is called).
      const stageTimeoutMs = Math.max(1, Math.floor(Math.min(
        configuredTurnTimeoutMs,
        Math.max(Math.min(configuredTurnTimeoutMs, 8_000), turnTimeoutMs - queuedMs),
      )));
      turnDeadline = AbortSignal.timeout(stageTimeoutMs);
      turnSignal = AbortSignal.any([controller.signal, turnDeadline]);
      const existingTurn = await awaitWithAbort(
        ports.turns.getTurn(toIdentityScope(principal), turnId, turnSignal), turnSignal, isCancelled,
      ).catch((error: unknown) => {
        if (turnSignal.aborted || error instanceof BrainError) throw error;
        throw persistenceError(error, 'The turn record could not be checked.');
      });
      if (existingTurn) throw new BrainError('CONFLICT', 'Turn ID already exists in this scope.');
      const session = await awaitWithAbort(ports.sessions.getSession(scope, turnSignal), turnSignal, isCancelled)
        .catch((error: unknown) => {
          if (turnSignal.aborted || error instanceof BrainError) throw error;
          throw persistenceError(error, 'The session could not be loaded.');
        });
      if (!session) throw new BrainError('NOT_FOUND', 'Session was not found in this scope.');
      if (session.status !== 'active') throw new BrainError('CONFLICT', 'Session is closed.');
      const identity = toIdentityScope(principal);
      const [recentMessages, memories, retrieved] = await Promise.all([
        awaitWithAbort(ports.messages.listMessages(scope, Math.min(100, contextMessageLimit * 4), turnSignal), turnSignal, isCancelled)
          .catch((error: unknown) => degradeOptionalDependency(
            error, 'conversation-history', 'CONTEXT_UNAVAILABLE', [] as readonly ConversationMessage[],
          )),
        principal.userId
          ? awaitWithAbort(ports.memory.listObservations(identity, Math.min(100, learnerMemoryLimit * 4), turnSignal), turnSignal, isCancelled)
            .catch((error: unknown) => degradeOptionalDependency(
              error, 'learner-memory', 'MEMORY_UNAVAILABLE', [] as readonly LearnerObservation[],
            ))
          : Promise.resolve([] as readonly LearnerObservation[]),
        ports.educationalContext
          ? awaitWithAbort(ports.educationalContext.retrieve({
            scope,
            query: message,
            limit: Math.min(20, contextMessageLimit),
            signal: turnSignal,
          }), turnSignal, isCancelled)
            .catch((error: unknown) => degradeOptionalDependency(
              error, 'educational-references', 'CONTEXT_UNAVAILABLE', [] as const,
            ))
          : Promise.resolve([] as const),
      ]);
      ensureTurnActive();
      const userPreferences = resolveUserPreferences(memories, command.productContext);
      const temporaryPreferences = sanitizeTemporaryPreferences(command.preferences);
      const turnLanguage = temporaryPreferences.language ?? (typeof command.locale === 'string' && /^[\p{L}][\p{L}\p{M} -]{0,34}$/u.test(command.locale.trim()) ? command.locale.trim() : undefined);
      const memoryEnabled = userPreferences.memoryEnabled !== false;
      const contextualMemories = memoryEnabled
        ? memories.filter((item) => userPreferences.inferredMemoryEnabled !== false || item.status === 'verified' || item.origin === 'explicit')
        : memories.filter((item) => item.kind === 'user-preferences');
      const heuristicIntent = understandIntent({ message });
      const plan = planReasoning({
        message,
        intent: heuristicIntent,
        historyCount: recentMessages.length,
        maxOutputTokens: options.modelGateway.maxOutputTokens,
      });
      const context = selectContext({
        scope,
        currentMessage: message,
        recentMessages,
        memories: contextualMemories,
        retrieved,
        now: ports.clock.now(),
        ...(command.memoryScope ? { memoryScope: { type: command.memoryScope.type, id: command.memoryScope.id } } : {}),
      }, contextMessageLimit, Math.max(256, options.modelGateway.maxInputTokens - 512), learnerMemoryLimit);
      if (context.approximateTokens > options.modelGateway.maxInputTokens) {
        throw new BrainError('BUDGET_EXCEEDED', 'The selected context exceeds the configured input token budget.');
      }
      ensureTurnActive();

      const stages: DecisionTrace['stages'][number][] = ['intent-rules', 'context-selection'];
      const budget = gateway.createTurnBudget();
      let analysis: IntentAnalysis | undefined;
      let analysisFallback = false;
      let providerFallbackUsed = false;
      if (plan.analyzeIntent) {
        stages.push('intent-analysis');
        try {
          const result = await gateway.generateStructured({
            messages: composeAnalysisPrompt({ message, intent: heuristicIntent, depth: plan.depth, context }),
            maxOutputTokens: plan.analysisTokenLimit,
            responseSchema: IntentAnalysisSchema,
            task: 'analysis',
            reasoningDepth: plan.depth,
            signal: turnSignal,
          }, budget);
          analysis = result.answer;
          if (result.fallbackUsed) {
            providerFallbackUsed = true;
            stages.push('provider-fallback');
          }
        } catch (error) {
          const normalized = asBrainError(error);
          if (turnSignal.aborted || ![
            'PROVIDER_UNAVAILABLE',
            'PROVIDER_AUTH_FAILED',
            'PROVIDER_MODEL_NOT_FOUND',
            'PROVIDER_REQUEST_REJECTED',
            'PROVIDER_TIMEOUT',
            'RATE_LIMITED',
            'INVALID_MODEL_OUTPUT',
            'BUDGET_EXCEEDED',
          ].includes(normalized.code)) {
            throw normalized;
          }
          logSafely(ports.logger, 'warn', {
            requestId, turnId, stage: 'intent-analysis', code: normalized.code,
            retryable: normalized.retryable, details: normalized.details,
          }, 'turn.analysis_degraded_to_rules');
          analysisFallback = true;
        }
      }

      const intent = resolvedIntentKind(heuristicIntent, analysis);
      const boardComplexity = analysis?.complexity
        ?? (plan.depth === 'deep' ? 'complex' : plan.depth === 'balanced' ? 'moderate' : 'simple');
      const responseReasoningDepth = boardComplexity === 'complex'
        ? 'deep'
        : boardComplexity === 'moderate' ? 'balanced' : 'fast';
      const responseTokenLimit = boardComplexity === 'complex'
        ? options.modelGateway.maxOutputTokens
        : boardComplexity === 'moderate'
          ? Math.min(900, options.modelGateway.maxOutputTokens)
          : Math.min(512, options.modelGateway.maxOutputTokens);
      const eligibleMemory = selectLearnerMemory(contextualMemories, {
        now: ports.clock.now(), query: message, limit: learnerMemoryLimit,
        ...(command.memoryScope ? { memoryScope: { type: command.memoryScope.type, id: command.memoryScope.id } } : {}),
      });
      const learnerLevel = inferLearnerLevel(eligibleMemory);
      const strategy = chooseTeachingStrategy({
        intent,
        profile,
        ...(command.preferences?.strategy ? { requested: command.preferences.strategy } : {}),
        learnerLevel,
        ...(analysis ? {
          candidateStrategies: analysis.candidateStrategies,
          complexity: analysis.complexity,
        } : {}),
      });
      stages.push('strategy-selection', 'policy-decision');

      const responseMessages = composePrompt({
        profileId: profile.id,
        ...(command.systemPrompt ? { systemPrompt: command.systemPrompt } : {}),
        intent,
        ...(analysis ? { objective: analysis.objective } : {}),
        learnerLevel,
        reasoningDepth: responseReasoningDepth,
        boardComplexity,
        strategy: strategy.strategy,
        currentMessage: message,
        ...((turnLanguage ?? userPreferences.language)
          ? { locale: turnLanguage ?? userPreferences.language } : {}),
        ...((command.preferences?.responseStyle ?? profile.responseStyle)
          ? { responseStyle: command.preferences?.responseStyle ?? profile.responseStyle } : {}),
        personalization: userPreferences,
        temporaryPreferences,
        ...(command.memoryScope ? { memoryScope: command.memoryScope } : {}),
        history: context.messages,
      });
      let responseBudgetAvailable = true;
      let responseProviderAvailable = true;
      let responseLatencyAvailable = true;
      let decisionInput = {
        intent: heuristicIntent,
        ...(analysis ? { analysis } : {}),
        contextCompleteness: context.completeness,
        plan,
        sessionActive: session.status === 'active',
        budgetAvailable: true,
        latencyAvailable: true,
        providerAvailable: true,
        allowedCapabilities: ports.capabilities.list(),
        strategy: strategy.strategy,
        learnerLevel,
      };
      let decision = makeDecision(decisionInput);
      if (decision.selectedAction === 'answer') {
        responseBudgetAvailable = gateway.canAfford({ messages: responseMessages, maxOutputTokens: responseTokenLimit }, budget);
        responseProviderAvailable = gateway.hasProvider({
          task: 'response', reasoningDepth: responseReasoningDepth, maxOutputTokens: responseTokenLimit,
        });
        responseLatencyAvailable = turnTimeoutMs - (globalThis.performance.now() - startedAt)
          > Math.min(150, turnTimeoutMs / 10);
        decisionInput = {
          ...decisionInput,
          budgetAvailable: responseBudgetAvailable,
          latencyAvailable: responseLatencyAvailable,
          providerAvailable: responseProviderAvailable,
        };
        decision = makeDecision(decisionInput);
      }
      let responseText: string;
      let responseSummary: string | null = null;
      let responseMemoryCandidates: readonly MemoryCandidate[] = [];
      let responseVisuals: BrainResponse['response']['presentation']['visuals'] = [];
      let completionState: BrainResponse['completion']['state'] = 'complete';
      if (decision.selectedAction === 'finish') {
        responseText = detectFallbackLanguage(message) === 'zh'
          ? FINISH_RECOVERY_ZH
          : 'Okay, I will pause here. Tell me when you are ready to continue.';
        completionState = 'interrupted';
      } else if (decision.selectedAction === 'clarify') {
        responseText = analysis?.clarificationQuestion ?? clarificationText(intent);
      } else if (decision.selectedAction === 'safe-fallback') {
        responseText = decisionInput.sessionActive
          ? !responseBudgetAvailable
            ? detectFallbackLanguage(message) === 'zh'
              ? BUDGET_RECOVERY_ZH
              : 'That is a big question to cover all at once. Let’s focus on one part first.'
            : detectFallbackLanguage(message) === 'zh'
              ? GENERAL_LESSON_RECOVERY_ZH
              : GENERAL_LESSON_RECOVERY
          : 'Let’s reopen this lesson before we continue.';
        completionState = 'interrupted';
        stages.push('safe-fallback');
      } else {
        stages.push('response-generation');
        try {
          const result = await gateway.generate({
            messages: responseMessages,
            maxOutputTokens: responseTokenLimit,
            reasoningDepth: responseReasoningDepth,
            signal: turnSignal,
            stream: {
              onTextDelta: async (text) => {
                if (!text || turnSignal.aborted) return;
                textDeltaSequence += 1;
                hasProvisionalText = true;
                const sequence = textDeltaSequence;
                deltaPublishChain = deltaPublishChain.then(() => publishSafely(ports, {
                  ...eventBase,
                  type: 'content.text.delta',
                  data: { sequence, text, provisional: true },
                }, turnSignal)).catch(() => { /* publishSafely logs its own failures. */ });
              },
              onReset: async (reason) => {
                if (!hasProvisionalText) return;
                hasProvisionalText = false;
                deltaPublishChain = deltaPublishChain.then(() => publishSafely(ports, {
                  ...eventBase,
                  type: 'content.text.reset',
                  data: { afterSequence: textDeltaSequence, reason },
                }, turnSignal)).catch(() => { /* publishSafely logs its own failures. */ });
              },
            },
          }, budget);
          responseText = result.answer.text;
          responseSummary = result.answer.contextUpdate?.summary?.trim() || null;
          responseMemoryCandidates = result.answer.contextUpdate?.memoryCandidates ?? [];
          responseVisuals = result.answer.visuals;
          providerFallbackUsed ||= result.fallbackUsed;
          if (providerFallbackUsed && !stages.includes('provider-fallback')) stages.push('provider-fallback');
          decision = makeDecision({ ...decisionInput, providerFallbackUsed });
        } catch (error) {
          const normalized = asBrainError(error);
          const fallback = fallbackFor(normalized, detectFallbackLanguage(message));
          // Only a learner-initiated cancel skips the safe message. A deadline
          // timeout used to abort here too, making the designed graceful
          // fallback unreachable — the learner got a bare turn.cancelled.
          if (!fallback || isCancelled()) throw normalized;
          logSafely(ports.logger, 'warn', {
            requestId, turnId, stage: 'response-generation', code: normalized.code,
            retryable: normalized.retryable, details: normalized.details,
          }, 'turn.response_degraded_to_safe_message');
          responseText = fallback;
          completionState = 'interrupted';
          stages.push('safe-fallback');
          decision = {
            selectedAction: 'safe-fallback', confidence: 1,
            reasonCodes: [normalized.code === 'BUDGET_EXCEEDED'
              ? 'turn-budget-safe-fallback'
              : normalized.code === 'PROVIDER_TIMEOUT' ? 'provider-timeout-safe-fallback'
                : normalized.code === 'RATE_LIMITED' ? 'provider-rate-limited-safe-fallback'
                : normalized.code === 'INVALID_MODEL_OUTPUT' ? 'invalid-model-output-safe-fallback'
                  : 'provider-unavailable-safe-fallback'],
            factors: normalized.code === 'BUDGET_EXCEEDED'
              ? [{ factor: 'turn-budget', outcome: 'vetoes' }]
              : normalized.code === 'PROVIDER_TIMEOUT'
                ? [{ factor: 'latency-budget', outcome: 'vetoes' }, { factor: 'model-availability', outcome: 'limits' }]
                : normalized.code === 'RATE_LIMITED'
                  ? [{ factor: 'provider-rate-limit', outcome: 'vetoes' }]
                : normalized.code === 'INVALID_MODEL_OUTPUT'
                  ? [{ factor: 'model-output-validation', outcome: 'vetoes' }]
                : [{ factor: 'model-availability', outcome: 'vetoes' }],
          };
        }
      }

      if (analysisFallback) {
        decision = {
          ...decision,
          reasonCodes: [...decision.reasonCodes, 'structured-analysis-fell-back-to-rules'],
          factors: [...decision.factors, { factor: 'structured-analysis', outcome: 'limits' }],
        };
      }
      const action = decision.selectedAction;
      const trace = decisionTrace({
        action,
        confidence: decision.confidence,
        depth: responseReasoningDepth,
        reasons: [...decision.reasonCodes, strategy.reasonCode],
        factors: decision.factors,
        stages,
      });
      const response = buildBrainResponse({
        requestId,
        turnId,
        sessionId: command.sessionId,
        text: responseText,
        intent,
        strategy: strategy.strategy,
        confidence: analysis?.confidence ?? heuristicIntent.confidence,
        capabilities: decision.selectedAction === 'answer' ? [...planCapabilities(intent, message, ports.capabilities)] : [],
        behaviours: [...planBehaviour(intent)],
        summary: responseSummary,
        visuals: responseVisuals,
        nextAction: action === 'answer'
          ? 'continue'
          : action === 'finish' ? 'finish' : 'clarify',
        decisionTrace: trace,
        completionState,
        usage: budget.usage,
      });
      // After a deadline-driven graceful fallback the turn deadline has already
      // fired: only a learner-initiated cancel stops the commit, and persistence
      // gets a bounded fresh window (the old code let the fired deadline abort
      // the fallback before it was ever saved).
      if (isCancelled()) {
        throw new BrainError('REQUEST_CANCELLED', 'The turn was cancelled by the learner.', true);
      }
      const completionSignal = turnSignal.aborted
        ? AbortSignal.any([controller.signal, AbortSignal.timeout(2_000)])
        : turnSignal;
      const now = ports.clock.now().toISOString();
      const entries: readonly ConversationMessage[] = [
        { messageId: randomId('msg'), role: 'user', content: message, createdAt: now, requestId },
        { messageId: randomId('msg'), role: 'assistant', content: response.response.text, createdAt: now, requestId },
      ];
      const storedTurn: StoredTurn = { turnId, sessionId: command.sessionId, requestId, response, createdAt: now };
      await awaitWithAbort(
        ports.turns.commitTurn(scope, storedTurn, entries, completionSignal), completionSignal, isCancelled,
      ).catch((error: unknown) => {
        if (completionSignal.aborted || error instanceof BrainError) throw error;
        throw persistenceError(error, 'The completed turn could not be saved.');
      });
      // Conversation summaries are updated only after the turn has committed.
      // They are user-scoped, bounded, replaceable records—not raw message dumps.
      if (responseSummary && principal.userId && memoryEnabled && userPreferences.inferredMemoryEnabled !== false) {
        const summaryScope = command.memoryScope ?? { type: 'conversation' as const, id: command.sessionId };
        const safeScopeId = summaryScope.id.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 96);
        const observationId = `summary_${summaryScope.type}_${safeScopeId}`.slice(0, 128);
        const category = summaryScope.type === 'project' ? 'project_goal' as const : 'conversation' as const;
        const existingSummary = memories.find((item) => item.observationId === observationId);
        if (existingSummary?.origin !== 'explicit') {
          try {
            await ports.memory.addObservation(identity, {
              observationId,
              kind: 'conversation-summary',
              value: { summary: responseSummary.slice(0, 2_000), scopeLabel: command.memoryScope?.label?.slice(0, 120) ?? null, sessionId: command.sessionId },
              status: 'inferred',
              source: 'brain:validated-conversation-summary',
              confidence: 0.92,
              createdAt: now,
              updatedAt: now,
              expiresAt: null,
              category,
              scopeType: summaryScope.type,
              scopeId: safeScopeId,
              origin: 'inferred',
            });
          } catch (error) {
            logSafely(ports.logger, 'warn', { requestId, turnId, dependency: 'conversation-summary', causeName: error instanceof Error ? error.name : undefined }, 'turn.memory_summary_save_failed');
          }
        }
      }
      if (principal.userId && memoryEnabled && userPreferences.inferredMemoryEnabled !== false && responseMemoryCandidates.length > 0) {
        const normalizedValue = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
        const stableHash = (value: string) => {
          let hash = 2166136261;
          for (const character of normalizedValue(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
          return (hash >>> 0).toString(36);
        };
        for (const candidate of responseMemoryCandidates) {
          if (!candidate || candidate.confidence < 0.85 || !candidate.value.trim() || candidate.evidence.trim().length < 8) continue;
          if (candidate.category === 'project_goal' && command.memoryScope?.type !== 'project') continue;
          const matching = memories.find((item) => item.category === candidate.category && item.kind === candidate.kind
            && (candidate.category !== 'project_goal' || item.scopeId === command.memoryScope?.id));
          if (matching?.status === 'verified' || matching?.origin === 'explicit') continue;
          if (matching?.status === 'inferred' && matching.confidence >= candidate.confidence) continue;
          const candidateScope = candidate.category === 'project_goal'
            ? { type: 'project' as const, id: command.memoryScope!.id }
            : { type: 'user' as const, id: principal.userId };
          const observationId = matching?.observationId
            ?? `candidate_${candidate.category}_${stableHash(candidate.kind + ':' + candidateScope.id + ':' + candidate.value)}`.slice(0, 128);
          try {
            await ports.memory.addObservation(identity, {
              observationId,
              kind: candidate.kind,
              value: { value: candidate.value.slice(0, 1_000), evidence: candidate.evidence.slice(0, 500) },
              status: 'inferred', source: 'brain:validated-memory-candidate', confidence: candidate.confidence,
              createdAt: now, updatedAt: now, expiresAt: null,
              category: candidate.category, scopeType: candidateScope.type, scopeId: candidateScope.id,
              origin: 'inferred',
            });
          } catch (error) {
            logSafely(ports.logger, 'warn', { requestId, turnId, dependency: 'memory-candidate', causeName: error instanceof Error ? error.name : undefined }, 'turn.memory_candidate_save_failed');
          }
        }
      }
      const committedEventBase = { ...eventBase, occurredAt: now };
      const eventSequenceDeadline = AbortSignal.timeout(1_000);
      // Flush queued delta publishes so completion events stay ordered after
      // the streamed text, but never let a slow publisher stall completion.
      await Promise.race([
        deltaPublishChain,
        new Promise<void>((resolve) => { setTimeout(resolve, 2_000); }),
      ]);
      for (const [index, block] of response.response.blocks.entries()) {
        if (eventSequenceDeadline.aborted) break;
        await publishSafely(ports, {
          ...committedEventBase, type: 'content.block.completed', data: { index, block },
        }, eventSequenceDeadline);
      }
      for (const capability of response.capabilities) {
        if (eventSequenceDeadline.aborted) break;
        await publishSafely(ports, { ...committedEventBase, type: 'capability.requested', data: capability }, eventSequenceDeadline);
      }
      for (const behaviour of response.behaviours) {
        if (eventSequenceDeadline.aborted) break;
        await publishSafely(ports, { ...committedEventBase, type: 'avatar.intent', data: behaviour }, eventSequenceDeadline);
      }
      if (!eventSequenceDeadline.aborted && response.contextUpdate.summary !== null) {
        await publishSafely(ports, {
          ...committedEventBase, type: 'context.updated', data: { summary: response.contextUpdate.summary },
        }, eventSequenceDeadline);
      }
      // turn.completed is the event frontends rely on to unlock the UI. It must
      // go out even when the shared block/behaviour budget is spent, otherwise
      // learners wait on a completion event that never arrives.
      await publishSafely(ports, { ...committedEventBase, type: 'turn.completed' }, eventSequenceDeadline.aborted ? AbortSignal.timeout(2_000) : eventSequenceDeadline);
      logSafely(ports.logger, 'info', {
        requestId, turnId, applicationId: principal.applicationId, tenantId: principal.tenantId,
        provider: 'providerId' in ports.modelProvider ? ports.modelProvider.providerId : 'routed',
        estimatedCostUsd: budget.spentUsd,
        durationMs: Math.round(globalThis.performance.now() - startedAt),
        strategy: strategy.strategy,
        selectedAction: decision.selectedAction,
        reasonCodes: decision.reasonCodes,
        providerFallbackUsed,
        usage: budget.usage,
      }, 'turn.completed');
      return response;
    } catch (error) {
      const brainError = asBrainError(error);
      logSafely(ports.logger, 'warn', {
        requestId,
        turnId,
        applicationId: principal.applicationId,
        tenantId: principal.tenantId,
        code: brainError.code,
        retryable: brainError.retryable,
        details: brainError.details,
        causeName: brainError.cause instanceof Error ? brainError.cause.name : undefined,
      }, 'turn.failed');
      const eventBase = {
        requestId,
        turnId,
        sessionId: command.sessionId,
        applicationId: principal.applicationId,
        tenantId: principal.tenantId,
        occurredAt: ports.clock.now().toISOString(),
      };
      if (hasProvisionalText) {
        await publishSafely(ports, {
          ...eventBase,
          type: 'content.text.reset',
          data: { afterSequence: textDeltaSequence, reason: 'turn-failed' },
        });
        hasProvisionalText = false;
      }
      if (brainError.code === 'REQUEST_CANCELLED' || brainError.code === 'PROVIDER_TIMEOUT') {
        await publishSafely(ports, { ...eventBase, type: 'turn.cancelled', data: { code: brainError.code } });
      } else {
        await publishSafely(ports, { ...eventBase, type: 'turn.failed', data: { code: brainError.code } });
      }
      throw brainError;
    } finally {
      try { command.signal?.removeEventListener('abort', abortFromCaller); } catch { /* Ignore nonstandard signal cleanup failures. */ }
      releaseSession?.();
      activeTurns.delete(activeKey);
    }
  }

  async function getTurn(principal: Principal, turnId: string): Promise<StoredTurn | undefined> {
    assertTrustedPrincipal(principal);
    if (typeof turnId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(turnId)) {
      throw new BrainError('INVALID_REQUEST', 'Turn ID has an invalid format.');
    }
    try {
      return await ports.turns.getTurn(toIdentityScope(principal), turnId);
    } catch (error) {
      throw persistenceError(error, 'The turn record could not be loaded.');
    }
  }

  function cancelTurn(principal: Principal, turnId: string): boolean {
    assertTrustedPrincipal(principal);
    if (typeof turnId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(turnId)) return false;
    const controller = activeTurns.get(registryKey(principal, turnId));
    if (!controller) return false;
    controller.abort();
    return true;
  }

  async function closeSession(principal: Principal, sessionId: string): Promise<boolean> {
    assertTrustedPrincipal(principal);
    if (typeof sessionId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(sessionId)) {
      throw new BrainError('INVALID_REQUEST', 'Session ID has an invalid format.');
    }
    const sessionQueueKey = JSON.stringify([
      principal.applicationId, principal.tenantId, principal.userId ?? null, sessionId,
    ]);
    const waitSignal = AbortSignal.timeout(sessionQueueTimeoutMs);
    let release: (() => void) | undefined;
    try {
      release = await acquireSessionQueue(sessionQueues, sessionQueueKey, waitSignal, () => false)
        .catch((error: unknown) => {
          if (!waitSignal.aborted) throw error;
          throw new BrainError(
            'PERSISTENCE_UNAVAILABLE',
            'The session is still processing an earlier turn and could not be closed yet.',
            true,
            { cause: error instanceof Error ? error : undefined },
          );
        });
      return await ports.sessions.close(sessionScope(principal, sessionId), ports.clock.now().toISOString());
    } catch (error) {
      throw persistenceError(error, 'The session could not be closed.');
    } finally {
      release?.();
    }
  }

  async function saveLearnerObservation(principal: Principal, observation: LearnerObservation): Promise<void> {
    assertTrustedPrincipal(principal);
    if (!principal.userId) throw new BrainError('FORBIDDEN', 'A verified user identity is required to save learner context.');
    if (!observation || typeof observation !== 'object') throw new BrainError('INVALID_REQUEST', 'Learner observation is invalid.');
    let serializedValue: string | undefined;
    try { serializedValue = JSON.stringify(observation.value); } catch { /* Reject host values that cannot be persisted safely. */ }
    if (typeof observation.observationId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(observation.observationId)
      || typeof observation.kind !== 'string' || !observation.kind.trim() || observation.kind.length > 80
      || typeof observation.source !== 'string' || !observation.source.trim() || observation.source.length > 120
      || !['verified', 'inferred'].includes(observation.status)
      || !Number.isFinite(observation.confidence) || observation.confidence < 0 || observation.confidence > 1
      || typeof observation.createdAt !== 'string'
      || !Number.isFinite(Date.parse(observation.createdAt))
      || (observation.expiresAt !== null && typeof observation.expiresAt !== 'string')
      || (observation.expiresAt !== null && !Number.isFinite(Date.parse(observation.expiresAt)))
      || serializedValue === undefined || serializedValue.length > 4_000
      || (observation.category !== undefined && !['user_profile', 'knowledge', 'project_goal', 'conversation'].includes(observation.category))
      || (observation.scopeType !== undefined && !['user', 'project', 'conversation', 'product'].includes(observation.scopeType))
      || (observation.scopeId !== undefined && observation.scopeId !== null && (typeof observation.scopeId !== 'string' || observation.scopeId.length > 128))
      || (observation.origin !== undefined && !['explicit', 'inferred', 'system'].includes(observation.origin))) {
      throw new BrainError('INVALID_REQUEST', 'Learner observation is invalid.');
    }
    const safeObservation: LearnerObservation = { ...observation, value: JSON.parse(serializedValue) as unknown };
    try {
      await ports.memory.addObservation(toIdentityScope(principal), safeObservation);
    } catch (error) {
      if (error instanceof BrainError) throw error;
      throw new BrainError('MEMORY_UNAVAILABLE', 'Learner memory could not be saved.', false, {
        cause: error instanceof Error ? error : undefined,
      });
    }
  }

  async function listLearnerObservations(principal: Principal, limit = learnerMemoryLimit): Promise<readonly LearnerObservation[]> {
    assertTrustedPrincipal(principal);
    if (!principal.userId) throw new BrainError('FORBIDDEN', 'A verified user identity is required to read learner context.');
    if (!Number.isFinite(limit) || limit < 0) throw new BrainError('INVALID_REQUEST', 'Memory limit must be a non-negative number.');
    try {
      return await ports.memory.listObservations(toIdentityScope(principal), Math.max(0, Math.min(100, Math.trunc(limit))));
    } catch (error) {
      if (error instanceof BrainError) throw error;
      throw new BrainError('MEMORY_UNAVAILABLE', 'Learner memory could not be loaded.', false, {
        cause: error instanceof Error ? error : undefined,
      });
    }
  }

  async function deleteLearnerObservation(principal: Principal, observationId: string): Promise<boolean> {
    assertTrustedPrincipal(principal);
    if (!principal.userId) throw new BrainError('FORBIDDEN', 'A verified user identity is required to delete learner context.');
    if (typeof observationId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(observationId)) {
      throw new BrainError('INVALID_REQUEST', 'Observation ID has an invalid format.');
    }
    try {
      return await ports.memory.deleteObservation(toIdentityScope(principal), observationId);
    } catch (error) {
      if (error instanceof BrainError) throw error;
      throw new BrainError('MEMORY_UNAVAILABLE', 'Learner memory could not be deleted.', false, {
        cause: error instanceof Error ? error : undefined,
      });
    }
  }

  function processTurn(input: ProcessTurnInput): Promise<BrainResponse> {
    if (!input || typeof input !== 'object') {
      return Promise.reject(new BrainError('INVALID_REQUEST', 'Turn request is invalid.'));
    }
    const { principal, ...command } = input;
    return processTeachingTurn(principal, command);
  }

  return {
    createSession,
    processTurn,
    getTurn,
    cancelTurn,
    closeSession,
    capabilities: () => ports.capabilities.list(),
    saveLearnerObservation,
    listLearnerObservations,
    deleteLearnerObservation,
    diagnostics: () => ({ version: BRAIN_VERSION, capabilities: ports.capabilities.list(), persistence: 'host-supplied' }),
  };
}
