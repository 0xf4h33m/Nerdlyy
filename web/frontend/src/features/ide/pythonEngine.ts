'use client';

import type {
  Challenge,
  EngineRunOptions,
  EngineTestBatch,
  EngineTestResult,
  PyEngine,
} from '../engines/types';

/**
 * Thin React-facing adapter around the vendored classic Python engine.
 * The engine itself is the original tested module (CPython/WASM worker,
 * streaming output, timeout kill, package installs, challenge judge).
 */

export type PythonEngineState = 'idle' | 'booting' | 'ready' | 'running' | 'crashed';

export interface PythonRunResult {
  ok: boolean;
  output: string;
  error: string;
  elapsedMs: number;
  timedOut: boolean;
}

export interface PythonRunHandlers {
  onOutput?: (text: string, stream: 'stdout' | 'stderr') => void;
  onStdio?: (text: string) => void;
  onDebug?: (event: { line?: number; locals?: Record<string, string> }) => void;
  onInputRequest?: (prompt: string) => void;
  onInputCancelled?: () => void;
}

let enginePromise: Promise<PyEngine> | null = null;
let listenerInstalled = false;
const statusListeners = new Set<(state: PythonEngineState) => void>();

function normaliseState(state: string): PythonEngineState {
  return state === 'booting' ||
    state === 'ready' ||
    state === 'running' ||
    state === 'crashed'
    ? state
    : 'idle';
}

/**
 * The engine module is imported lazily because its worker bootstrap touches
 * `document` at module scope. It is still bundled by the app (not loaded from
 * a compatibility URL), so no extra network round-trip is needed for the logic.
 */
export function getPythonEngine(): Promise<PyEngine> {
  if (!enginePromise) {
    enginePromise = import('./engine/python-engine.js').then((module) => {
      const engine = module.default;
      if (!listenerInstalled) {
        engine.onChange((state) => {
          const next = normaliseState(state);
          statusListeners.forEach((listener) => listener(next));
        });
        listenerInstalled = true;
      }
      return engine;
    });
    enginePromise.catch(() => {
      enginePromise = null;
    });
  }
  return enginePromise;
}

export function subscribePythonEngine(
  listener: (state: PythonEngineState) => void,
): () => void {
  statusListeners.add(listener);
  void getPythonEngine()
    .then((engine) => listener(normaliseState(engine.status())))
    .catch(() => listener('idle'));
  return () => {
    statusListeners.delete(listener);
  };
}

export async function ensurePythonReady(): Promise<string> {
  const engine = await getPythonEngine();
  return engine.load();
}

function normaliseRun(result: Awaited<ReturnType<PyEngine['run']>>): PythonRunResult {
  return {
    ok: Boolean(result.ok),
    output: result.output ?? '',
    error: result.error ?? '',
    elapsedMs: Number(result.elapsed) || 0,
    timedOut: Boolean(result.timedOut),
  };
}

export async function runPython(
  code: string,
  options: {
    stdin?: string;
    timeoutMs?: number;
    interactive?: boolean;
    debug?: boolean;
    persistent?: boolean;
    handlers?: PythonRunHandlers;
  } = {},
): Promise<PythonRunResult> {
  const engine = await getPythonEngine();
  const handlers = options.handlers ?? {};
  const engineOptions: EngineRunOptions = {
    stdin: options.stdin ?? '',
    timeoutMs: options.timeoutMs ?? 12000,
    interactive: Boolean(options.interactive),
    debug: Boolean(options.debug),
    persistent: Boolean(options.persistent),
    onOutput: handlers.onOutput,
    onStdio: handlers.onStdio,
    onDebug: handlers.onDebug,
    onInputRequest: handlers.onInputRequest,
    onInputCancelled: handlers.onInputCancelled,
  };
  return normaliseRun(await engine.run(code, engineOptions));
}

export function stopPython(): void {
  void getPythonEngine()
    .then((engine) => {
      engine.cancelTests();
      engine.respawn();
    })
    .catch(() => {
      // A failed boot has no worker to stop.
    });
}

export function sendPythonStdin(line: string): void {
  void getPythonEngine()
    .then((engine) => engine.stdinSend(line))
    .catch(() => {
      // Interactive input is only available while a run is waiting.
    });
}

export function cancelPythonStdin(): void {
  void getPythonEngine()
    .then((engine) => engine.stdinCancel())
    .catch(() => {
      // Nothing waiting.
    });
}

export async function installPythonPackage(
  name: string,
): Promise<{ ok: boolean; error: string; log: string }> {
  const engine = await getPythonEngine();
  const result = await engine.installPackage(name, false, 90000);
  return {
    ok: Boolean(result.ok),
    error: result.error ?? '',
    log: result.log ?? '',
  };
}

export async function listPythonPackages(): Promise<{
  ok: boolean;
  error: string;
  log: string;
  specs: string[];
}> {
  const engine = await getPythonEngine();
  const result = await engine.listPackages();
  return {
    ok: Boolean(result.ok),
    error: result.error ?? '',
    log: result.log ?? '',
    specs: engine.installedSpecs(),
  };
}

export async function judgeChallenge(
  challenge: Challenge,
  code: string,
  onEach?: (result: EngineTestResult, index: number, total: number) => void,
): Promise<EngineTestBatch> {
  const engine = await getPythonEngine();
  await engine.load();
  return engine.runTests(challenge, code, onEach);
}

export async function pythonEngineInfo(): Promise<{
  state: PythonEngineState;
  version: string;
  interactive: boolean;
}> {
  const engine = await getPythonEngine();
  return {
    state: normaliseState(engine.status()),
    version: engine.version(),
    interactive: engine.interactiveAvailable(),
  };
}
