import { Value } from 'typebox/value';
import { TextStreamEventSchema, TextStreamResetSchema, type TextStreamEvent, type TextStreamSourceChunk } from './contracts.js';
import { TextError } from './errors.js';

export interface TextStreamOptions {
  readonly requestId?: string;
  readonly signal?: AbortSignal;
  readonly maxCharacters?: number;
  readonly maxChunkCharacters?: number;
}

type NextResult<T> = { readonly aborted: true } | { readonly aborted: false; readonly result: IteratorResult<T> };

function nextWithAbort<T>(iterator: AsyncIterator<T>, signal?: AbortSignal): Promise<NextResult<T>> {
  if (!signal) return Promise.resolve(iterator.next()).then((result) => ({ aborted: false, result }));
  if (signal.aborted) return Promise.resolve({ aborted: true });
  return new Promise((resolve, reject) => {
    const cleanup = (): void => signal.removeEventListener('abort', onAbort);
    const onAbort = (): void => { cleanup(); resolve({ aborted: true }); };
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) {
      onAbort();
      return;
    }
    Promise.resolve().then(() => iterator.next()).then(
      (result) => { cleanup(); resolve({ aborted: false, result }); },
      (error: unknown) => { cleanup(); reject(error); },
    );
  });
}

function validateOptions(options: TextStreamOptions): void {
  const maxCharacters = options.maxCharacters ?? 24_000;
  const maxChunkCharacters = options.maxChunkCharacters ?? 2_000;
  if (!Number.isSafeInteger(maxCharacters) || maxCharacters < 1 || maxCharacters > 24_000
    || !Number.isSafeInteger(maxChunkCharacters) || maxChunkCharacters < 1 || maxChunkCharacters > 12_000) {
    throw new TypeError('Text stream limits must be positive bounded integers.');
  }
  if (options.requestId !== undefined && !/^[A-Za-z0-9._:-]{1,128}$/.test(options.requestId)) {
    throw new TypeError('Text stream request ID is invalid.');
  }
  if (options.signal !== undefined && (!options.signal
    || typeof options.signal.aborted !== 'boolean'
    || typeof options.signal.addEventListener !== 'function'
    || typeof options.signal.removeEventListener !== 'function')) {
    throw new TypeError('Text stream cancellation signal is invalid.');
  }
}

function event(input: TextStreamEvent): TextStreamEvent {
  if (!Value.Check(TextStreamEventSchema, input)) {
    throw new TextError('STREAM_SOURCE_FAILED', 'Text stream event failed contract validation.');
  }
  return input;
}

async function* runStream(source: AsyncIterable<TextStreamSourceChunk>, options: TextStreamOptions): AsyncGenerator<TextStreamEvent> {
  let iterator: AsyncIterator<TextStreamSourceChunk> | undefined;
  const requestId = options.requestId;
  const maxCharacters = options.maxCharacters ?? 24_000;
  const maxChunkCharacters = options.maxChunkCharacters ?? 2_000;
  let totalCharacters = 0;
  let sequence = 0;
  let sourceCompleted = false;

  const withRequestId = <T extends Omit<TextStreamEvent, 'version' | 'requestId'>>(value: T): TextStreamEvent => ({
    version: '1', ...value, ...(requestId ? { requestId } : {}),
  } as TextStreamEvent);

  try {
    if (options.signal?.aborted) {
      yield event(withRequestId({
        type: 'text.cancelled', code: 'REQUEST_CANCELLED', partialCharacters: 0,
      }));
      return;
    }
    iterator = source[Symbol.asyncIterator]();
    while (true) {
      const next = await nextWithAbort(iterator, options.signal);
      if (next.aborted) {
        yield event(withRequestId({
          type: 'text.cancelled', code: 'REQUEST_CANCELLED', partialCharacters: totalCharacters,
        }));
        return;
      }
      if (next.result.done) {
        sourceCompleted = true;
        yield event(withRequestId({ type: 'text.completed', totalCharacters }));
        return;
      }
      const chunk: unknown = next.result.value;
      if (chunk && typeof chunk === 'object' && 'type' in chunk && chunk.type === 'reset') {
        if (!Value.Check(TextStreamResetSchema, chunk)) {
          yield event(withRequestId({ type: 'text.failed', code: 'INVALID_STREAM_CHUNK', partialCharacters: totalCharacters }));
          return;
        }
        totalCharacters = 0;
        yield event(withRequestId({ type: 'text.reset', sequence, reason: chunk.reason }));
        sequence += 1;
        continue;
      }
      if (typeof chunk !== 'string') {
        yield event(withRequestId({
          type: 'text.failed', code: 'INVALID_STREAM_CHUNK', partialCharacters: totalCharacters,
        }));
        return;
      }
      const codePoints = [...chunk];
      const nextTotal = totalCharacters + codePoints.length;
      if (nextTotal > maxCharacters) {
        yield event(withRequestId({
          type: 'text.failed', code: 'OUTPUT_TOO_LARGE', partialCharacters: totalCharacters,
        }));
        return;
      }
      totalCharacters = nextTotal;
      for (let offset = 0; offset < codePoints.length; offset += maxChunkCharacters) {
        if (options.signal?.aborted) {
          yield event(withRequestId({
            type: 'text.cancelled', code: 'REQUEST_CANCELLED', partialCharacters: totalCharacters - codePoints.length + offset,
          }));
          return;
        }
        const text = codePoints.slice(offset, offset + maxChunkCharacters).join('');
        if (text) yield event(withRequestId({ type: 'text.delta', sequence, text }));
        sequence += 1;
      }
    }
  } catch {
    if (options.signal?.aborted) {
      yield event(withRequestId({
        type: 'text.cancelled', code: 'REQUEST_CANCELLED', partialCharacters: totalCharacters,
      }));
    } else {
      yield event(withRequestId({
        type: 'text.failed', code: 'STREAM_SOURCE_FAILED', partialCharacters: totalCharacters,
      }));
    }
  } finally {
    if (!sourceCompleted && iterator && typeof iterator.return === 'function') {
      try { void Promise.resolve(iterator.return()).catch(() => {}); } catch { /* Best-effort source cleanup. */ }
    }
  }
}

/**
 * Adapts any async iterable text source to validated ordered events. It does not
 * call Brain or any provider. After a terminal error/cancel event, partial deltas
 * remain explicitly incomplete and no `text.completed` event is emitted.
 */
export function streamTextChunks(
  source: AsyncIterable<TextStreamSourceChunk>,
  options: TextStreamOptions = {},
): AsyncGenerator<TextStreamEvent> {
  validateOptions(options);
  if (!source || typeof source[Symbol.asyncIterator] !== 'function') {
    throw new TextError('INVALID_STREAM_CHUNK', 'Text stream source must be an async iterable.');
  }
  return runStream(source, options);
}
