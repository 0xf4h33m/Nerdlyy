import { BrainError, type BrainErrorCode } from '../../domain/errors.js';

const STREAM_DONE = Symbol('sse-done');

export function providerStatusError(status: number, provider = 'unknown'): BrainError {
  const code: BrainErrorCode = status === 401 || status === 403 ? 'PROVIDER_AUTH_FAILED'
    : status === 404 ? 'PROVIDER_MODEL_NOT_FOUND'
      : status === 400 || status === 413 || status === 422 ? 'PROVIDER_REQUEST_REJECTED'
        : status === 429 ? 'RATE_LIMITED'
          : status === 408 || status === 504 ? 'PROVIDER_TIMEOUT'
            : 'PROVIDER_UNAVAILABLE';
  const retryable = status === 429 || status === 408 || status === 504 || status >= 500;
  return new BrainError(code, 'The model provider returned an unsuccessful response.',
    retryable, { details: { provider, upstreamStatus: status } });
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
      let boundary = /\r?\n\r?\n/.exec(buffer);
      while (boundary) {
        const frame = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        if (frame.length > 128_000) {
          throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider stream exceeded the event size limit.');
        }
        const event = parseFrame(frame);
        if (event !== undefined) {
          if (event === STREAM_DONE) return;
          yield event;
        }
        boundary = /\r?\n\r?\n/.exec(buffer);
      }
      // The limit applies to one pending event, not to a batch of complete events.
      if (buffer.length > 128_000) {
        throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider stream exceeded the event size limit.');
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
    // Cancel an unfinished body so early exits release the provider connection instead of leaking it.
    try { await reader.cancel(); } catch { /* The stream may already be closed or aborted. */ }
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
