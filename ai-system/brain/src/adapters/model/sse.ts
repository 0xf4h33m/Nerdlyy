import { BrainError } from '../../domain/errors.js';

const STREAM_DONE = Symbol('sse-done');

export function providerStatusError(status: number): BrainError {
  const code = status === 429 ? 'RATE_LIMITED'
    : status === 408 || status === 504 ? 'PROVIDER_TIMEOUT'
      : 'PROVIDER_UNAVAILABLE';
  return new BrainError(code, 'The model provider returned status ' + status + '.',
    status === 429 || status === 408 || status === 504 || status >= 500);
}

export async function* readSseJson(response: Response): AsyncGenerator<unknown> {
  if (!response.body) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no streaming body.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let dataLines: string[] = [];
  const parseFrame = (frame: string): unknown | typeof STREAM_DONE | undefined => {
    if (!frame) return undefined;
    for (const line of frame.split(/\r?\n/)) {
      if (!line || line.startsWith(':')) continue;
      const colon = line.indexOf(':');
      const field = colon < 0 ? line : line.slice(0, colon);
      if (field !== 'data') continue;
      const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
      dataLines.push(value);
    }
    if (dataLines.length === 0) return undefined;
    const data = dataLines.join('\n');
    dataLines = [];
    if (data === '[DONE]') return STREAM_DONE;
    try {
      return JSON.parse(data) as unknown;
    } catch (error) {
      throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned malformed streaming data.', false, { cause: error });
    }
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      if (buffer.length > 128_000) {
        throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider stream exceeded the event size limit.');
      }
      let boundary = /\r?\n\r?\n/.exec(buffer);
      while (boundary) {
        const frame = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const event = parseFrame(frame);
        if (event !== undefined) {
          if (event === STREAM_DONE) return;
          yield event;
        }
        boundary = /\r?\n\r?\n/.exec(buffer);
      }
      if (done) break;
    }
    if (buffer.trim()) {
      const event = parseFrame(buffer);
      if (event !== undefined && event !== STREAM_DONE) yield event;
    }
  } catch (error) {
    if (error instanceof BrainError) throw error;
    throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider stream ended unexpectedly.', true, {
      cause: error instanceof Error ? error : undefined,
    });
  } finally {
    try { reader.releaseLock(); } catch { /* Stream may already be released. */ }
  }
}

export function streamedProviderError(event: unknown): BrainError | undefined {
  if (!event || typeof event !== 'object') return undefined;
  const error = (event as { error?: unknown }).error;
  if (error === undefined) return undefined;
  const candidate = error && typeof error === 'object' ? error as { status?: unknown; code?: unknown } : {};
  return typeof candidate.status === 'number' ? providerStatusError(candidate.status)
    : new BrainError('PROVIDER_UNAVAILABLE', 'The model provider stream reported an error.', true);
}
