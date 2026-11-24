import { VoiceError } from './errors.js';
import type { VoiceAudioChunk } from './contracts.js';

export const DEFAULT_MAX_AUDIO_BYTES = 25 * 1024 * 1024;
export const MAX_AUDIO_CHUNK_BYTES = 4 * 1024 * 1024;

export function validateAudioChunk(value: unknown, expectedSequence: number): VoiceAudioChunk {
  if (!value || typeof value !== 'object') throw new VoiceError('INVALID_AUDIO', 'Audio chunk must be an object.');
  const chunk = value as Partial<VoiceAudioChunk>;
  if (chunk.version !== '1' || chunk.sequence !== expectedSequence || typeof chunk.mimeType !== 'string'
    || !/^[a-z0-9.+-]+\/[a-z0-9.+-]+(?:\s*;\s*[a-z0-9=._+-]+)*$/i.test(chunk.mimeType)
    || !(chunk.bytes instanceof Uint8Array) || chunk.bytes.byteLength < 1 || chunk.bytes.byteLength > MAX_AUDIO_CHUNK_BYTES
    || (chunk.durationMs !== undefined && (!Number.isFinite(chunk.durationMs) || chunk.durationMs < 0 || chunk.durationMs > 120_000))) {
    throw new VoiceError('INVALID_AUDIO', 'Audio chunk metadata or payload is invalid.');
  }
  return {
    version: '1', sequence: chunk.sequence, mimeType: chunk.mimeType,
    bytes: chunk.bytes.slice(),
    ...(chunk.durationMs !== undefined ? { durationMs: chunk.durationMs } : {}),
  };
}

export async function* boundedAudioChunks(
  source: AsyncIterable<VoiceAudioChunk>,
  options: { readonly maxBytes?: number; readonly signal?: AbortSignal } = {},
): AsyncGenerator<VoiceAudioChunk> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_AUDIO_BYTES;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 250 * 1024 * 1024) {
    throw new TypeError('Audio byte limit must be an integer between 1 and 262144000.');
  }
  let sequence = 0;
  let total = 0;
  let mimeType: string | undefined;
  try {
    for await (const raw of source) {
      if (options.signal?.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.');
      const chunk = validateAudioChunk(raw, sequence);
      if (mimeType !== undefined && chunk.mimeType !== mimeType) {
        throw new VoiceError('INVALID_AUDIO', 'Audio stream changed media format mid-stream.');
      }
      mimeType = chunk.mimeType;
      total += chunk.bytes.byteLength;
      if (total > maxBytes) throw new VoiceError('AUDIO_TOO_LARGE', 'Audio stream exceeds the configured size limit.');
      sequence += 1;
      yield chunk;
    }
  } catch (error) {
    if (error instanceof VoiceError) throw error;
    if (options.signal?.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.', { cause: error });
    throw new VoiceError('INVALID_AUDIO', 'Audio source failed while streaming.', { cause: error });
  }
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.');
}

export async function* abortableIterable<T>(source: AsyncIterable<T>, signal: AbortSignal): AsyncGenerator<T> {
  const iterator = source[Symbol.asyncIterator]();
  try {
    while (true) {
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.');
      const next = await new Promise<IteratorResult<T> | undefined>((resolve, reject) => {
        if (signal.aborted) { resolve(undefined); return; }
        let settled = false;
        const cleanup = (): void => signal.removeEventListener('abort', onAbort);
        const onAbort = (): void => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(undefined);
        };
        signal.addEventListener('abort', onAbort, { once: true });
        Promise.resolve().then(() => iterator.next()).then((result) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(result);
        }, (error: unknown) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(error);
        });
      });
      if (next === undefined) throw new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.');
      if (next.done) return;
      yield next.value;
    }
  } finally {
    if (typeof iterator.return === 'function') {
      try { void Promise.resolve(iterator.return()).catch(() => {}); } catch { /* Best-effort source cleanup. */ }
    }
  }
}

export function abortablePromise<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.'));
  return new Promise((resolve, reject) => {
    const cleanup = (): void => signal.removeEventListener('abort', onAbort);
    const onAbort = (): void => { cleanup(); reject(new VoiceError('REQUEST_CANCELLED', 'Audio operation was cancelled.')); };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => { cleanup(); resolve(value); },
      (error: unknown) => { cleanup(); reject(error); },
    );
  });
}
