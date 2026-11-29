'use client';

import { runPython } from './pythonEngine';

export interface RunResult {
  ok: boolean;
  output: string;
  error: string;
  elapsedMs: number;
  timedOut: boolean;
}

export interface RunOptions {
  stdin?: string;
  timeoutMs?: number;
}

/**
 * Compatibility adapter for the structured Python lesson examples.
 *
 * All Python execution now runs through the same isolated Web Worker used by
 * the IDE, Labs, and challenge runner. This avoids loading a second Pyodide
 * runtime on the UI thread and gives examples the same timeout/respawn path.
 */
export async function runPythonCode(code: string, options: RunOptions = {}): Promise<RunResult> {
  try {
    const result = await runPython(code, {
      stdin: options.stdin ?? '',
      timeoutMs: options.timeoutMs ?? 8_000,
      interactive: false,
    });
    return {
      ok: result.ok,
      output: result.output,
      error: result.error,
      elapsedMs: result.elapsedMs,
      timedOut: result.timedOut,
    };
  } catch (error) {
    return {
      ok: false,
      output: '',
      error: error instanceof Error ? error.message : 'The Python example could not be run.',
      elapsedMs: 0,
      timedOut: false,
    };
  }
}
