import { Value } from 'typebox/value';
import {
  SessionEventSchema,
  type ActionOutcome, type JsonData, type SessionAction, type SessionActionContext,
  type SessionEvent, type SessionParticipant, type SessionParticipants, type SessionTurnPlan, type SessionTurnResult,
} from './contracts.js';
import { SessionSyncError } from './errors.js';
import { assertJsonData, validateTurnPlan } from './validation.js';

type WithoutEventEnvelope<T> = T extends unknown ? Omit<T, 'version' | 'sequence' | 'sessionId' | 'timeMs'> : never;
type SessionEventInput = WithoutEventEnvelope<SessionEvent>;

interface QueuedTurn {
  readonly plan: SessionTurnPlan;
  readonly controller: AbortController;
  readonly externalSignal?: AbortSignal;
  readonly onExternalAbort?: () => void;
  readonly resolve: (result: SessionTurnResult) => void;
  readonly promise: Promise<SessionTurnResult>;
}

export interface SessionCoordinatorOptions {
  readonly sessionId: string;
  readonly participants?: SessionParticipants;
  readonly maxPendingTurns?: number;
  readonly maxTurnsPerSession?: number;
  readonly actionTimeoutMs?: number;
  readonly now?: () => number;
}

export interface SubmitTurnOptions { readonly signal?: AbortSignal }

/** Serial, bounded coordinator. It owns ordering and cancellation, not engine policy. */
export class SessionCoordinator {
  readonly #sessionId: string;
  readonly #participants: SessionParticipants;
  readonly #maxPending: number;
  readonly #maxTurns: number;
  readonly #actionTimeoutMs: number;
  readonly #now: () => number;
  readonly #listeners = new Set<(event: SessionEvent) => void>();
  readonly #seenTurns = new Set<string>();
  readonly #queue: QueuedTurn[] = [];
  #sequence = 0;
  #lastTime = 0;
  #active: QueuedTurn | undefined;
  #activeActionId: string | undefined;
  #pumping: Promise<void> | undefined;
  #closing = false;
  #closePromise: Promise<void> | undefined;

  constructor(options: SessionCoordinatorOptions) {
    if (!/^[A-Za-z0-9._:-]{1,128}$/.test(options.sessionId)) throw new SessionSyncError('INVALID_SESSION', 'Session ID is invalid.');
    this.#sessionId = options.sessionId;
    this.#participants = options.participants ?? {};
    this.#maxPending = boundedInteger(options.maxPendingTurns ?? 4, 1, 32, 'Pending turn limit');
    this.#maxTurns = boundedInteger(options.maxTurnsPerSession ?? 1_000, 1, 10_000, 'Session turn limit');
    this.#actionTimeoutMs = boundedInteger(options.actionTimeoutMs ?? 15_000, 1, 120_000, 'Action timeout');
    this.#now = options.now ?? (() => performance.now());
    if (typeof this.#now !== 'function') throw new TypeError('Session clock must be a function.');
  }

  get sessionId(): string { return this.#sessionId; }
  get pendingTurns(): number { return this.#queue.length; }
  get activeTurnId(): string | undefined { return this.#active?.plan.turnId; }

  subscribe(listener: (event: SessionEvent) => void): () => void {
    if (typeof listener !== 'function') throw new TypeError('Session listener must be a function.');
    if (this.#closing) throw new SessionSyncError('SESSION_CLOSED', 'Session is closed.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  submit(planValue: unknown, options: SubmitTurnOptions = {}): Promise<SessionTurnResult> {
    if (this.#closing) throw new SessionSyncError('SESSION_CLOSED', 'Session is closing or closed.');
    const plan = validateTurnPlan(planValue);
    if (this.#seenTurns.has(plan.turnId)) throw new SessionSyncError('DUPLICATE_TURN', 'Turn IDs must be unique within a session.');
    if (this.#seenTurns.size >= this.#maxTurns) throw new SessionSyncError('TURN_LIMIT', 'Session turn limit has been reached.');
    if (this.#queue.length >= this.#maxPending) throw new SessionSyncError('BACKPRESSURE', 'Pending turn queue is full.');
    if (options.signal !== undefined && (!options.signal || typeof options.signal.aborted !== 'boolean'
      || typeof options.signal.addEventListener !== 'function' || typeof options.signal.removeEventListener !== 'function')) {
      throw new SessionSyncError('INVALID_PLAN', 'Cancellation signal is invalid.');
    }
    this.#seenTurns.add(plan.turnId);
    let resolve!: (result: SessionTurnResult) => void;
    const promise = new Promise<SessionTurnResult>((res) => { resolve = res; });
    const controller = new AbortController();
    const onExternalAbort = options.signal ? (): void => { this.interrupt(plan.turnId, 'request-cancelled'); } : undefined;
    const task: QueuedTurn = {
      plan, controller, resolve, promise,
      ...(options.signal ? { externalSignal: options.signal } : {}),
      ...(onExternalAbort ? { onExternalAbort } : {}),
    };
    this.#queue.push(task);
    this.#emit({ type: 'turn.queued', turnId: plan.turnId, requestId: plan.requestId, actionCount: plan.actions.length });
    if (options.signal?.aborted) this.interrupt(plan.turnId, 'request-cancelled');
    else options.signal?.addEventListener('abort', onExternalAbort!, { once: true });
    this.#ensurePump();
    return promise;
  }

  /** Interrupts a specific active or queued turn; stale turn IDs have no effect. */
  interrupt(turnId: string, reason = 'interrupted'): boolean {
    const safeReason = /^[a-z][a-z0-9-]{0,79}$/.test(reason) ? reason : 'interrupted';
    if (this.#active?.plan.turnId === turnId) {
      this.#active.controller.abort(safeReason);
      return true;
    }
    const index = this.#queue.findIndex((task) => task.plan.turnId === turnId);
    if (index < 0) return false;
    const [task] = this.#queue.splice(index, 1);
    if (!task) return false;
    this.#detachExternalAbort(task);
    this.#emit({ type: 'turn.interrupted', turnId, reason: safeReason });
    task.resolve(result(turnId, 'interrupted', []));
    return true;
  }

  /** Stops accepting turns, interrupts active work, and waits for cancellation to settle. */
  close(): Promise<void> {
    if (this.#closePromise) return this.#closePromise;
    this.#closing = true;
    for (const task of [...this.#queue]) this.interrupt(task.plan.turnId, 'session-closed');
    if (this.#active) this.interrupt(this.#active.plan.turnId, 'session-closed');
    this.#closePromise = (async () => {
      await this.#pumping;
      this.#emit({ type: 'session.closed' });
      this.#listeners.clear();
    })();
    return this.#closePromise;
  }

  #ensurePump(): void {
    if (this.#pumping) return;
    this.#pumping = Promise.resolve().then(() => this.#pump()).finally(() => {
      this.#pumping = undefined;
      if (this.#queue.length > 0 && !this.#closing) this.#ensurePump();
    });
  }

  async #pump(): Promise<void> {
    while (this.#queue.length > 0 && !this.#closing) {
      const task = this.#queue.shift();
      if (!task) continue;
      this.#active = task;
      const answer = await this.#run(task);
      this.#detachExternalAbort(task);
      if (this.#active === task) this.#active = undefined;
      task.resolve(answer);
    }
  }

  async #run(task: QueuedTurn): Promise<SessionTurnResult> {
    const { plan } = task;
    this.#emit({ type: 'turn.started', turnId: plan.turnId, requestId: plan.requestId });
    const outcomes: ActionOutcome[] = [];
    let anyFailed = false;
    for (let index = 0; index < plan.actions.length; index += 1) {
      if (task.controller.signal.aborted) {
        this.#emit({ type: 'turn.interrupted', turnId: plan.turnId, reason: abortReason(task.controller.signal) });
        return result(plan.turnId, 'interrupted', outcomes);
      }
      const action = plan.actions[index]!;
      const port = this.#participants[action.capability];
      if (!port) {
        this.#emit({ type: 'action.started', turnId: plan.turnId, actionId: action.id, capability: action.capability, command: action.command });
        this.#emit({ type: 'action.failed', turnId: plan.turnId, actionId: action.id, code: 'CAPABILITY_UNAVAILABLE' });
        outcomes.push({ actionId: action.id, status: 'failed', code: 'CAPABILITY_UNAVAILABLE' });
        anyFailed = true;
        if (action.failurePolicy === 'stop-turn') return this.#stopAfterFailure(task, outcomes, plan.actions, index, action.id);
        continue;
      }
      this.#emit({ type: 'action.started', turnId: plan.turnId, actionId: action.id, capability: action.capability, command: action.command });
      const executed = await this.#execute(task, action, port);
      if (executed.status === 'interrupted') {
        this.#emit({ type: 'turn.interrupted', turnId: plan.turnId, reason: abortReason(task.controller.signal) });
        return result(plan.turnId, 'interrupted', outcomes);
      }
      if (executed.status === 'failed') {
        this.#emit({ type: 'action.failed', turnId: plan.turnId, actionId: action.id, code: executed.code });
        outcomes.push({ actionId: action.id, status: 'failed', code: executed.code });
        anyFailed = true;
        if (action.failurePolicy === 'stop-turn') return this.#stopAfterFailure(task, outcomes, plan.actions, index, action.id);
        continue;
      }
      this.#emit({ type: 'action.completed', turnId: plan.turnId, actionId: action.id, ...(executed.result === undefined ? {} : { result: executed.result }) });
      outcomes.push({ actionId: action.id, status: 'completed', ...(executed.result === undefined ? {} : { result: executed.result }) });
    }
    const status = anyFailed ? 'partial' : 'completed';
    this.#emit({ type: 'turn.completed', turnId: plan.turnId, status });
    return result(plan.turnId, status, outcomes);
  }

  async #execute(task: QueuedTurn, action: SessionAction, port: SessionParticipant): Promise<
    | { readonly status: 'completed'; readonly result?: JsonData }
    | { readonly status: 'failed'; readonly code: 'PARTICIPANT_FAILED' | 'TIMEOUT' | 'INVALID_RESULT' }
    | { readonly status: 'interrupted' }
  > {
    const child = new AbortController();
    let timedOut = false;
    const relayAbort = (): void => child.abort(task.controller.signal.reason);
    task.controller.signal.addEventListener('abort', relayAbort, { once: true });
    const context: SessionActionContext = {
      sessionId: this.#sessionId, turnId: task.plan.turnId, requestId: task.plan.requestId,
      actionId: action.id, signal: child.signal,
      emit: (event) => {
        try { assertJsonData(event, 'Participant event'); }
        catch { return false; }
        if (child.signal.aborted || this.#active !== task || this.#activeActionId !== action.id || task.controller.signal.aborted) return false;
        try { this.#emit({ type: 'participant.event', turnId: task.plan.turnId, actionId: action.id, capability: action.capability, event }); }
        catch { return false; }
        return true;
      },
    };
    let rejectAbort!: (error: Error) => void;
    const aborted = new Promise<never>((_resolve, reject) => { rejectAbort = reject; });
    const onChildAbort = (): void => {
      try { void Promise.resolve(port.cancel?.(context, timedOut ? 'timeout' : abortReason(task.controller.signal))).catch(() => {}); }
      catch { /* Adapter cancellation is best effort; the coordinator still settles its turn. */ }
      rejectAbort(new Error(timedOut ? 'timeout' : 'cancelled'));
    };
    child.signal.addEventListener('abort', onChildAbort, { once: true });
    const timeout = setTimeout(() => { timedOut = true; child.abort('timeout'); }, this.#actionTimeoutMs);
    try {
      if (task.controller.signal.aborted) {
        child.abort(task.controller.signal.reason);
        return { status: 'interrupted' };
      }
      this.#activeActionId = action.id;
      const operation = Promise.resolve().then(() => port.execute(action, context));
      const value = await Promise.race([operation, aborted]);
      if (this.#activeActionId === action.id) this.#activeActionId = undefined;
      if (value !== undefined) assertJsonData(value, 'Participant result');
      return { status: 'completed', ...(value === undefined ? {} : { result: value }) };
    } catch (error) {
      if (this.#activeActionId === action.id) this.#activeActionId = undefined;
      if (task.controller.signal.aborted) return { status: 'interrupted' };
      if (timedOut) return { status: 'failed', code: 'TIMEOUT' };
      if (child.signal.aborted) return { status: 'failed', code: 'PARTICIPANT_FAILED' };
      if (error instanceof SessionSyncError && error.code === 'INVALID_PLAN') return { status: 'failed', code: 'INVALID_RESULT' };
      return { status: 'failed', code: 'PARTICIPANT_FAILED' };
    } finally {
      clearTimeout(timeout);
      if (this.#activeActionId === action.id) this.#activeActionId = undefined;
      child.signal.removeEventListener('abort', onChildAbort);
      task.controller.signal.removeEventListener('abort', relayAbort);
    }
  }

  #stopAfterFailure(task: QueuedTurn, outcomes: ActionOutcome[], actions: readonly SessionAction[], failedIndex: number, actionId: string): SessionTurnResult {
    for (const skipped of actions.slice(failedIndex + 1)) {
      this.#emit({ type: 'action.skipped', turnId: task.plan.turnId, actionId: skipped.id, code: 'EARLIER_ACTION_FAILED' });
      outcomes.push({ actionId: skipped.id, status: 'skipped', code: 'EARLIER_ACTION_FAILED' });
    }
    this.#emit({ type: 'turn.failed', turnId: task.plan.turnId, actionId, code: 'STOPPED_AFTER_ACTION_FAILURE' });
    return result(task.plan.turnId, 'failed', outcomes);
  }

  #detachExternalAbort(task: QueuedTurn): void {
    if (task.externalSignal && task.onExternalAbort) task.externalSignal.removeEventListener('abort', task.onExternalAbort);
  }

  #emit(value: SessionEventInput): void {
    const candidate = this.#now();
    const timeMs = Number.isFinite(candidate) && candidate >= this.#lastTime ? candidate : this.#lastTime;
    this.#lastTime = timeMs;
    const event = { ...value, version: '1' as const, sequence: this.#sequence, sessionId: this.#sessionId, timeMs } as SessionEvent;
    if (!Value.Check(SessionEventSchema, event)) throw new SessionSyncError('INVALID_SESSION', 'Coordinator produced an invalid event.');
    this.#sequence += 1;
    for (const listener of this.#listeners) {
      try {
        const returned: unknown = listener(event);
        if (returned && typeof returned === 'object' && 'then' in returned && typeof returned.then === 'function') {
          void Promise.resolve(returned).catch(() => {});
        }
      } catch { /* Listener failures cannot disrupt engine sequencing. */ }
    }
  }
}

function boundedInteger(value: number, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new TypeError(`${label} must be an integer between ${min} and ${max}.`);
  return value;
}

function abortReason(signal: AbortSignal): string {
  const reason: unknown = signal.reason;
  return typeof reason === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(reason) ? reason : 'interrupted';
}

function result(turnId: string, status: SessionTurnResult['status'], actions: readonly ActionOutcome[]): SessionTurnResult {
  return Object.freeze({ version: '1', turnId, status, actions: Object.freeze([...actions]) });
}
