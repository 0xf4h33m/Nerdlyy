import { Value } from 'typebox/value';
import type { TSchema } from 'typebox';
import {
  ENGINE_PACKAGE_MANIFEST, EngineIdSchema, SystemEventSchema,
  type CapabilityBinding, type EngineId, type EngineModule,
  type JsonData, type SystemEvent, type SystemRuntime, type SystemSnapshot,
} from './contracts.js';
import { AiSystemError } from './errors.js';

type WithoutSystemEnvelope<T> = T extends unknown ? Omit<T, 'version' | 'sequence' | 'systemId' | 'atMs'> : never;
type SystemEventInput = WithoutSystemEnvelope<SystemEvent>;

interface ActiveRequest {
  readonly controller: AbortController;
  readonly done: Promise<void>;
  readonly resolveDone: () => void;
}

export interface AiSystemOptions {
  readonly systemId: string;
  readonly runtime: SystemRuntime;
  readonly engines?: readonly EngineModule[];
  readonly maxConcurrentCalls?: number;
  readonly defaultTimeoutMs?: number;
  /** Maximum time one engine start or stop hook may take before the transition fails. */
  readonly lifecycleTimeoutMs?: number;
  readonly now?: () => number;
}

export interface ExecuteOptions { readonly requestId: string; readonly signal?: AbortSignal; readonly timeoutMs?: number }

/** Optional engine composer. It wires injected public APIs; it owns no teaching or engine business logic. */
export class AiSystem {
  readonly #systemId: string;
  readonly #runtime: SystemRuntime;
  readonly #maxConcurrent: number;
  readonly #defaultTimeout: number;
  readonly #lifecycleTimeout: number;
  readonly #now: () => number;
  readonly #engines = new Map<EngineId, EngineModule>();
  readonly #capabilities = new Map<string, { readonly engine: EngineModule; readonly binding: CapabilityBinding }>();
  readonly #listeners = new Set<(event: SystemEvent) => void>();
  readonly #started: EngineId[] = [];
  readonly #active = new Map<string, ActiveRequest>();
  #sequence = 0;
  #lastAt = 0;
  #state: SystemSnapshot['state'] = 'idle';
  #transitioning = false;
  #closePromise: Promise<void> | undefined;

  constructor(options: AiSystemOptions) {
    if (!/^[A-Za-z0-9._:-]{1,128}$/.test(options.systemId)) throw new AiSystemError('INVALID_CONFIGURATION', 'System ID is invalid.');
    this.#systemId = options.systemId;
    this.#runtime = options.runtime;
    this.#maxConcurrent = boundedInteger(options.maxConcurrentCalls ?? 32, 1, 256, 'Maximum concurrent calls');
    this.#defaultTimeout = boundedInteger(options.defaultTimeoutMs ?? 30_000, 1, 120_000, 'Default timeout');
    this.#lifecycleTimeout = boundedInteger(options.lifecycleTimeoutMs ?? 30_000, 1, 120_000, 'Lifecycle timeout');
    this.#now = options.now ?? (() => performance.now());
    if (typeof this.#now !== 'function') throw new AiSystemError('INVALID_CONFIGURATION', 'System clock must be a function.');
    for (const engine of options.engines ?? []) this.registerEngine(engine);
  }

  get snapshot(): SystemSnapshot {
    return Object.freeze({
      version: '1.0.0', systemId: this.#systemId, runtime: this.#runtime, state: this.#state,
      engines: Object.freeze([...this.#engines.values()].map((engine) => Object.freeze({
        id: engine.id, packageName: engine.packageName, packageVersion: engine.packageVersion,
        state: this.#started.includes(engine.id) ? 'started' : this.#state === 'stopped' ? 'stopped' : 'registered',
      }))),
      capabilities: Object.freeze([...this.#capabilities.keys()].sort()), activeRequests: this.#active.size,
    });
  }

  registerEngine(engine: EngineModule): void {
    if (this.#state !== 'idle' || this.#transitioning) throw new AiSystemError('SYSTEM_BUSY', 'Engines can only be registered before system startup.');
    this.#validateEngine(engine);
    if (this.#engines.has(engine.id)) throw new AiSystemError('DUPLICATE_ENGINE', `Engine "${engine.id}" is already registered.`);
    for (const binding of engine.capabilities) {
      if (this.#capabilities.has(binding.name)) throw new AiSystemError('DUPLICATE_CAPABILITY', `Capability "${binding.name}" is already registered.`);
    }
    this.#engines.set(engine.id, engine);
    for (const binding of engine.capabilities) this.#capabilities.set(binding.name, { engine, binding });
  }

  subscribe(listener: (event: SystemEvent) => void): () => void {
    if (typeof listener !== 'function') throw new TypeError('System event listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async start(signal?: AbortSignal): Promise<SystemSnapshot> {
    if (this.#state !== 'idle') throw new AiSystemError('ALREADY_STARTED', 'AI system can only be started once.');
    if (this.#transitioning) throw new AiSystemError('SYSTEM_BUSY', 'AI system lifecycle transition is already active.');
    this.#transitioning = true;
    this.#state = 'starting';
    const localAbort = new AbortController();
    const onAbort = (): void => localAbort.abort('request-cancelled');
    if (signal?.aborted) localAbort.abort('request-cancelled');
    else signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const order = this.#resolveOrder();
      for (const engine of order) {
        if (localAbort.signal.aborted) throw new AiSystemError('REQUEST_CANCELLED', 'AI system startup was cancelled.');
        await this.#runLifecycleHook(engine, 'start', localAbort.signal);
        this.#started.push(engine.id);
        this.#emit({ type: 'engine.started', engineId: engine.id, packageName: engine.packageName, packageVersion: engine.packageVersion });
      }
      this.#state = 'started';
      this.#emit({ type: 'system.started', runtime: this.#runtime, engineIds: [...this.#started] });
      return this.snapshot;
    } catch (error) {
      this.#state = 'failed';
      await this.#stopStarted();
      if (error instanceof AiSystemError) throw error;
      throw new AiSystemError('ENGINE_FAILED', 'An engine failed during system startup.', { cause: error });
    } finally {
    signal?.removeEventListener('abort', onAbort);
      this.#transitioning = false;
    }
  }

  async execute(capabilityName: string, inputValue: unknown, options: ExecuteOptions): Promise<JsonData> {
    if (this.#state !== 'started') throw new AiSystemError('NOT_STARTED', 'AI system must be started before executing capabilities.');
    const entry = this.#capabilities.get(capabilityName);
    if (!entry) throw new AiSystemError('CAPABILITY_UNAVAILABLE', `Capability "${capabilityName}" is not registered.`);
    if (!/^[A-Za-z0-9._:-]{1,128}$/.test(options.requestId)) throw new AiSystemError('INVALID_CONFIGURATION', 'Request ID is invalid.');
    if (this.#active.has(options.requestId)) throw new AiSystemError('DUPLICATE_REQUEST', 'Request ID is already active.');
    if (this.#active.size >= this.#maxConcurrent) throw new AiSystemError('BACKPRESSURE', 'Concurrent capability limit has been reached.');
    if (options.signal !== undefined && (!options.signal || typeof options.signal.aborted !== 'boolean'
      || typeof options.signal.addEventListener !== 'function' || typeof options.signal.removeEventListener !== 'function')) {
      throw new AiSystemError('INVALID_CONFIGURATION', 'Cancellation signal is invalid.');
    }
    const timeoutMs = options.timeoutMs === undefined ? this.#defaultTimeout : boundedInteger(options.timeoutMs, 1, 120_000, 'Capability timeout');
    const input = validatePayload(inputValue, entry.binding.inputSchema, 'Capability input');
    const controller = new AbortController();
    let resolveDone!: () => void;
    const done = new Promise<void>((resolve) => { resolveDone = resolve; });
    this.#active.set(options.requestId, { controller, done, resolveDone });
    const onExternalAbort = (): void => controller.abort('request-cancelled');
    if (options.signal?.aborted) controller.abort('request-cancelled');
    else options.signal?.addEventListener('abort', onExternalAbort, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort('timeout'); }, timeoutMs);
    const context = { systemId: this.#systemId, requestId: options.requestId, signal: controller.signal, runtime: this.#runtime };
    let rejectAbort!: (error: Error) => void;
    const aborted = new Promise<never>((_resolve, reject) => { rejectAbort = reject; });
    const onAbort = (): void => rejectAbort(new Error('aborted'));
    controller.signal.addEventListener('abort', onAbort, { once: true });
    try {
      this.#emit({ type: 'capability.started', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id });
      if (controller.signal.aborted) throw new Error('aborted');
      const invoke = Promise.resolve().then(() => entry.binding.execute(input, context));
      const output = await Promise.race([invoke, aborted]);
      const checked = validatePayload(output, entry.binding.outputSchema, 'Capability output');
      this.#emit({ type: 'capability.completed', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id });
      return checked;
    } catch (error) {
      if (timedOut) {
        this.#emit({ type: 'capability.failed', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id, code: 'TIMEOUT' });
        throw new AiSystemError('TIMEOUT', `Capability "${capabilityName}" timed out.`, { cause: error });
      }
      if (controller.signal.aborted) {
        this.#emit({ type: 'capability.failed', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id, code: 'REQUEST_CANCELLED' });
        throw new AiSystemError('REQUEST_CANCELLED', `Capability "${capabilityName}" was cancelled.`, { cause: error });
      }
      if (error instanceof AiSystemError && error.code === 'INVALID_OUTPUT') {
        this.#emit({ type: 'capability.failed', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id, code: 'INVALID_OUTPUT' });
        throw error;
      }
      this.#emit({ type: 'capability.failed', requestId: options.requestId, capability: capabilityName, engineId: entry.engine.id, code: 'ENGINE_FAILED' });
      throw new AiSystemError('ENGINE_FAILED', `Capability "${capabilityName}" failed.`, { cause: error });
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener('abort', onAbort);
      options.signal?.removeEventListener('abort', onExternalAbort);
      const active = this.#active.get(options.requestId);
      if (active) {
        this.#active.delete(options.requestId);
        active.resolveDone();
      }
    }
  }

  close(): Promise<void> {
    if (this.#closePromise) return this.#closePromise;
    if (this.#transitioning) throw new AiSystemError('SYSTEM_BUSY', 'Cannot close during another system lifecycle transition.');
    if (this.#state === 'stopped') return Promise.resolve();
    this.#transitioning = true;
    this.#state = 'stopping';
    for (const active of this.#active.values()) active.controller.abort('request-cancelled');
    this.#closePromise = (async () => {
      try {
        await Promise.all([...this.#active.values()].map((active) => active.done));
        const errors = await this.#stopStarted();
        this.#state = 'stopped';
        this.#emit({ type: 'system.stopped', runtime: this.#runtime });
        this.#listeners.clear();
        if (errors.length > 0) throw new AiSystemError('DISPOSE_FAILED', 'One or more engine modules failed to stop cleanly.', { cause: errors[0] });
      } finally {
        // A stop hook failure must never leave the system permanently unclosable.
        this.#transitioning = false;
      }
    })();
    return this.#closePromise;
  }

  #validateEngine(engine: EngineModule): void {
    if (!engine || !Value.Check(EngineIdSchema, engine.id)) throw new AiSystemError('INVALID_CONFIGURATION', 'Engine ID is not recognized.');
    const manifest = ENGINE_PACKAGE_MANIFEST[engine.id];
    if (engine.packageName !== manifest.packageName || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?$/.test(engine.packageVersion)) {
      throw new AiSystemError('INVALID_CONFIGURATION', `Engine "${engine.id}" has invalid package metadata.`);
    }
    if (manifest.defaultRuntime !== 'shared' && engine.runtime !== manifest.defaultRuntime) {
      throw new AiSystemError('RUNTIME_MISMATCH', `Engine "${engine.id}" must use the ${manifest.defaultRuntime} runtime.`);
    }
    if (engine.runtime !== 'shared' && engine.runtime !== this.#runtime) throw new AiSystemError('RUNTIME_MISMATCH', `Engine "${engine.id}" cannot run in the ${this.#runtime} runtime.`);
    if (!Array.isArray(engine.capabilities)) throw new AiSystemError('INVALID_CONFIGURATION', `Engine "${engine.id}" must provide a capability list.`);
    const names = new Set<string>();
    for (const binding of engine.capabilities) {
      if (!binding || !/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(binding.name)
        || !binding.inputSchema || !binding.outputSchema || typeof binding.execute !== 'function') {
        throw new AiSystemError('INVALID_CONFIGURATION', `Engine "${engine.id}" contains an invalid capability binding.`);
      }
      if (names.has(binding.name)) throw new AiSystemError('DUPLICATE_CAPABILITY', `Engine "${engine.id}" repeats capability "${binding.name}".`);
      names.add(binding.name);
    }
    for (const dependency of engine.dependencies ?? []) {
      if (!Value.Check(EngineIdSchema, dependency)) throw new AiSystemError('INVALID_CONFIGURATION', `Engine "${engine.id}" declares an invalid dependency.`);
    }
  }

  #resolveOrder(): EngineModule[] {
    const order: EngineModule[] = [];
    const visiting = new Set<EngineId>();
    const visited = new Set<EngineId>();
    const visit = (id: EngineId): void => {
      if (visited.has(id)) return;
      if (visiting.has(id)) throw new AiSystemError('DEPENDENCY_CYCLE', 'Engine dependency graph contains a cycle.');
      const engine = this.#engines.get(id);
      if (!engine) throw new AiSystemError('MISSING_DEPENDENCY', `Required engine "${id}" is not registered.`);
      visiting.add(id);
      for (const dependency of [...(engine.dependencies ?? [])].toSorted()) visit(dependency);
      visiting.delete(id);
      visited.add(id);
      order.push(engine);
    };
    for (const id of [...this.#engines.keys()].toSorted()) visit(id);
    return order;
  }

  async #stopStarted(): Promise<unknown[]> {
    const errors: unknown[] = [];
    for (const id of [...this.#started].reverse()) {
      const engine = this.#engines.get(id);
      try { await this.#runLifecycleHook(engine, 'stop'); }
      catch (error) { errors.push(error); }
      this.#emit({ type: 'engine.stopped', engineId: id, packageName: engine!.packageName });
    }
    this.#started.length = 0;
    return errors;
  }

  /** Bounds an injected lifecycle hook so a stalled engine cannot block startup or shutdown forever. */
  async #runLifecycleHook(engine: EngineModule | undefined, phase: 'start' | 'stop', signal?: AbortSignal): Promise<void> {
    if (!engine) return;
    const hook = phase === 'start' ? engine.start : engine.stop;
    if (!hook) return;
    const controller = new AbortController();
    const onAbort = (): void => controller.abort('request-cancelled');
    if (signal?.aborted) controller.abort('request-cancelled');
    else signal?.addEventListener('abort', onAbort, { once: true });
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort('lifecycle-timeout');
        reject(new AiSystemError('TIMEOUT', `Engine "${engine.id}" did not ${phase} within the lifecycle timeout.`));
      }, this.#lifecycleTimeout);
    });
    const cancelled = new Promise<never>((_resolve, reject) => {
      const onCancel = (): void => reject(new AiSystemError(
        timedOut ? 'TIMEOUT' : 'REQUEST_CANCELLED',
        timedOut
          ? `Engine "${engine.id}" did not ${phase} within the lifecycle timeout.`
          : `Engine "${engine.id}" ${phase} was cancelled.`,
      ));
      if (controller.signal.aborted) onCancel();
      else controller.signal.addEventListener('abort', onCancel, { once: true });
    });
    const invocation = Promise.resolve().then(() => phase === 'start'
      ? engine.start?.(controller.signal)
      : engine.stop?.());
    // The losing side of the race may settle later; never let it become an unhandled rejection.
    invocation.catch(() => { /* Reported through the race or ignored after timeout. */ });
    cancelled.catch(() => { /* Reported through the race when cancellation or timeout wins. */ });
    try {
      await Promise.race([invocation, timeout, cancelled]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  #emit(value: SystemEventInput): void {
    let candidate: number;
    try { candidate = this.#now(); }
    catch { candidate = this.#lastAt; }
    const atMs = Number.isFinite(candidate) && candidate >= this.#lastAt ? candidate : this.#lastAt;
    this.#lastAt = atMs;
    const event = { ...value, version: '1' as const, sequence: this.#sequence, systemId: this.#systemId, atMs } as SystemEvent;
    if (!Value.Check(SystemEventSchema, event)) throw new AiSystemError('INVALID_CONFIGURATION', 'AI System produced an invalid lifecycle event.');
    this.#sequence += 1;
    for (const listener of this.#listeners) {
      try { listener(event); } catch { /* Event subscribers cannot interrupt engine execution. */ }
    }
  }
}

export function createAiSystem(options: AiSystemOptions): AiSystem { return new AiSystem(options); }

function validatePayload(value: unknown, schema: TSchema, label: string): JsonData {
  const errorCode = label === 'Capability input' ? 'INVALID_INPUT' : 'INVALID_OUTPUT';
  assertJson(value, label, errorCode);
  if (!Value.Check(schema, value)) throw new AiSystemError(label === 'Capability input' ? 'INVALID_INPUT' : 'INVALID_OUTPUT', `${label} does not match its registered schema.`);
  return value as JsonData;
}

function assertJson(value: unknown, label: string, errorCode: 'INVALID_INPUT' | 'INVALID_OUTPUT'): void {
  const seen = new Set<object>();
  let count = 0;
  const visit = (item: unknown, depth: number): void => {
    count += 1;
    if (count > 25_000 || depth > 24) throw new AiSystemError(errorCode, `${label} exceeds JSON data limits.`);
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return;
    if (typeof item === 'number' && Number.isFinite(item)) return;
    if (typeof item !== 'object' || seen.has(item)) throw new AiSystemError(errorCode, `${label} must contain acyclic JSON data only.`);
    const array = Array.isArray(item);
    const prototype = Object.getPrototypeOf(item) as object | null;
    if ((!array && prototype !== Object.prototype && prototype !== null) || (array && prototype !== Array.prototype && prototype !== null)) {
      throw new AiSystemError(errorCode, `${label} must use plain JSON objects.`);
    }
    seen.add(item);
    const keys = Reflect.ownKeys(item);
    if (keys.some((key) => typeof key !== 'string')) throw new AiSystemError(errorCode, `${label} cannot contain symbol keys.`);
    if (array) {
      for (let index = 0; index < item.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(item, String(index));
        if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) throw new AiSystemError(errorCode, `${label} cannot contain sparse arrays or accessors.`);
        visit(descriptor.value, depth + 1);
      }
    } else {
      for (const key of keys as string[]) {
        const descriptor = Object.getOwnPropertyDescriptor(item, key);
        if (!descriptor || !('value' in descriptor) || !descriptor.enumerable || ['__proto__', 'constructor', 'prototype'].includes(key)) {
          throw new AiSystemError(errorCode, `${label} contains an accessor, hidden, or reserved key.`);
        }
        visit(descriptor.value, depth + 1);
      }
    }
    seen.delete(item);
  };
  visit(value, 0);
  let serialized: string | undefined;
  try { serialized = JSON.stringify(value); }
  catch (error) { throw new AiSystemError(errorCode, `${label} could not be serialized.`, { cause: error }); }
  if (serialized === undefined || serialized.length > 256_000) throw new AiSystemError(errorCode, `${label} exceeds the maximum serialized size.`);
}

function boundedInteger(value: number, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new AiSystemError('INVALID_CONFIGURATION', `${label} must be between ${min} and ${max}.`);
  return value;
}
