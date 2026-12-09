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
  const contentType = response.headers.get('content-type');
  if (contentType && !/^text\/event-stream(?:\s*;|$)/iu.test(contentType.trim())) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned a non-SSE response for a streaming request.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const byteLength = (value: string): number => encoder.encode(value).byteLength;
  let buffer = '';
  let dataLines: string[] = [];
  const parseFrame = (frame: string): unknown | typeof STREAM_DONE | undefined => {
    if (!frame) return undefined;
    for (const line of frame.split(/\r\n|\r|\n/u)) {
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
      let boundary = /\r\n\r\n|\r\r|\n\n/u.exec(buffer);
      while (boundary) {
        const frame = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        if (byteLength(frame) > 128_000) {
          throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider stream exceeded the event size limit.');
        }
        const event = parseFrame(frame);
        if (event !== undefined) {
          if (event === STREAM_DONE) return;
          yield event;
        }
        boundary = /\r\n\r\n|\r\r|\n\n/u.exec(buffer);
      }
      // The limit applies to one pending event, not to a batch of complete events.
      if (byteLength(buffer) > 128_000) {
        throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider stream exceeded the event size limit.');
      }
      if (done) break;
    }
    if (buffer.trim()) {
      try {
        const event = parseFrame(buffer);
        if (event !== undefined && event !== STREAM_DONE) yield event;
      } catch (error) {
        // A connection drop mid-event leaves a truncated tail frame. That is a
        // retryable stream end, not permanently-bad model output — the old path
        // surfaced it as non-retryable INVALID_MODEL_OUTPUT and killed the turn.
        throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider stream ended mid-event.', true, {
          cause: error instanceof Error ? error : undefined,
        });
      }
    }
  } catch (error) {
    if (error instanceof BrainError) throw error;
    // A caller-initiated abort must surface as cancellation, not as a provider
    // outage: the old wrapper turned every user cancel / stage timeout into a
    // retryable PROVIDER_UNAVAILABLE and burned retries + failover on it.
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) throw error;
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
  const candidate = error && typeof error === 'object'
    ? error as { status?: unknown; code?: unknown; type?: unknown; message?: unknown }
    : {};
  if (typeof candidate.status === 'number') return providerStatusError(candidate.status);
  // Gemini streams errors as { error: { code, message, status } } and OpenAI as
  // { error: { message, type, code } } — neither carries a numeric status. The
  // old fallback made every streamed error retryable, burning 3 retries plus
  // failover on terminal request errors. Classify from the code/type instead.
  const text = [candidate.status, candidate.type, candidate.code, candidate.message]
    .filter((value): value is string | number => typeof value === 'string' || typeof value === 'number')
    .map((value) => String(value).toLowerCase())
    .join(' ');
  if (/invalid_argument|invalid_request|unauthenticated|permission_denied|failed_precondition|not_found|context_length|insufficient_quota|authentication|forbidden|rejected|unsupported/.test(text)) {
    return new BrainError('PROVIDER_REQUEST_REJECTED', 'The model provider stream reported a non-retryable error.', false);
  }
  if (/resource_exhausted|rate_limit|overloaded/.test(text)) {
    return new BrainError('RATE_LIMITED', 'The model provider stream reported a rate limit.', true);
  }
  return new BrainError('PROVIDER_UNAVAILABLE', 'The model provider stream reported an error.', true);
}
