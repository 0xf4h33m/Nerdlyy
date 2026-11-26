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

const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<{
      runPythonAsync: (code: string) => Promise<unknown>;
      setStdin: (opts: { stdin: () => string | null }) => void;
      setStdout: (opts: { batched: (msg: string) => void }) => void;
      setStderr: (opts: { batched: (msg: string) => void }) => void;
      globals: { set: (name: string, value: unknown) => void };
    }>;
  }
}

let scriptPromise: Promise<void> | null = null;
let pyodideInstance: Awaited<ReturnType<NonNullable<typeof window.loadPyodide>>> | null = null;

function ensurePyodideScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Python runtime requires a browser environment.'));
  }
  if (window.loadPyodide) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-nerdlyy-pyodide="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Pyodide script.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = PYODIDE_CDN;
    script.async = true;
    script.dataset.nerdlyyPyodide = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Pyodide from CDN.'));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

async function getPyodide() {
  if (pyodideInstance) {
    return pyodideInstance;
  }
  await ensurePyodideScript();
  if (!window.loadPyodide) {
    throw new Error('Pyodide loader unavailable.');
  }
  pyodideInstance = await window.loadPyodide({
    indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
  });
  return pyodideInstance;
}

export async function runPythonCode(code: string, options: RunOptions = {}): Promise<RunResult> {
  const startedAt = performance.now();
  const timeoutMs = options.timeoutMs ?? 8000;
  const lines = (options.stdin ?? '').replace(/\r\n/g, '\n').split('\n');
  let lineIndex = 0;

  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];

  let timerId: number | undefined;

  try {
    const py = await getPyodide();

    py.setStdin({
      stdin: () => {
        if (lineIndex >= lines.length) {
          return null;
        }
        const current = lines[lineIndex] ?? '';
        lineIndex += 1;
        return `${current}\n`;
      },
    });

    py.setStdout({
      batched: (chunk: string) => {
        stdoutChunks.push(chunk);
      },
    });

    py.setStderr({
      batched: (chunk: string) => {
        stderrChunks.push(chunk);
      },
    });

    const execPromise = py.runPythonAsync(code);
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = window.setTimeout(() => {
        reject(new Error(`Execution exceeded ${timeoutMs}ms limit.`));
      }, timeoutMs);
    });

    await Promise.race([execPromise, timeoutPromise]);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }

    const elapsedMs = Math.round(performance.now() - startedAt);
    return {
      ok: true,
      output: stdoutChunks.join('\n'),
      error: stderrChunks.join('\n'),
      elapsedMs,
      timedOut: false,
    };
  } catch (err) {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
    const elapsedMs = Math.round(performance.now() - startedAt);
    const message = err instanceof Error ? err.message : String(err);
    const timedOut = message.includes('exceeded');
    return {
      ok: false,
      output: stdoutChunks.join('\n'),
      error: [stderrChunks.join('\n'), message].filter(Boolean).join('\n'),
      elapsedMs,
      timedOut,
    };
  }
}
