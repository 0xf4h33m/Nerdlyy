import { Value } from 'typebox/value';
import { abortableIterable, boundedAudioChunks } from '../audio.js';
import {
  VoiceRecognitionEventSchema, VoiceSynthesisRequestSchema,
  VoiceTranscriptSchema, type VoiceAudioChunk, type VoiceRecognitionEvent,
} from '../contracts.js';
import { VoiceError } from '../errors.js';
import type { RecognitionProviderRequest, SynthesisProviderRequest, VoiceRecognitionProvider, VoiceSynthesisProvider } from '../providers.js';

export interface ServerVoiceHttpOptions {
  readonly fetch?: typeof fetch;
  readonly authorizationHeaders?: () => HeadersInit | Promise<HeadersInit>;
  readonly maxAudioBytes?: number;
}

export interface FetchRecognitionOptions extends ServerVoiceHttpOptions {
  readonly endpoint: string | URL;
}

export interface FetchSynthesisOptions extends ServerVoiceHttpOptions {
  readonly endpoint: string | URL;
}

export class FetchVoiceRecognitionProvider implements VoiceRecognitionProvider {
  readonly #endpoint: URL;
  readonly #fetch: typeof fetch;
  readonly #authorizationHeaders: (() => HeadersInit | Promise<HeadersInit>) | undefined;
  readonly #maxAudioBytes: number;

  constructor(options: FetchRecognitionOptions) {
    assertServerRuntime();
    this.#endpoint = validateEndpoint(options.endpoint);
    this.#fetch = options.fetch ?? fetch;
    this.#authorizationHeaders = options.authorizationHeaders;
    this.#maxAudioBytes = options.maxAudioBytes ?? 25 * 1024 * 1024;
  }

  async *recognize(request: RecognitionProviderRequest): AsyncGenerator<VoiceRecognitionEvent> {
    const parts: Uint8Array[] = [];
    let totalBytes = 0;
    let mimeType = 'application/octet-stream';
    for await (const chunk of boundedAudioChunks(abortableIterable(request.audio, request.signal), {
      maxBytes: this.#maxAudioBytes, signal: request.signal,
    })) {
      mimeType = chunk.mimeType;
      totalBytes += chunk.bytes.byteLength;
      parts.push(chunk.bytes);
    }
    if (totalBytes === 0) throw new VoiceError('INVALID_AUDIO', 'Transcription requires audio data.');
    const file = new Blob(parts.map((part) => part.slice().buffer as ArrayBuffer), { type: mimeType });
    const form = new FormData();
    form.append('audio', file, 'recording.bin');
    form.append('requestId', request.requestId);
    if (request.locale) form.append('locale', request.locale);
    let response: Response;
    try {
      response = await this.#fetch(this.#endpoint, {
        method: 'POST', body: form, signal: request.signal,
        headers: await this.#headers({ Accept: 'application/json, application/x-ndjson' }),
      });
    } catch (error) {
      if (request.signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Transcription request was cancelled.', { cause: error });
      throw new VoiceError('PROVIDER_FAILED', 'Transcription provider request failed.', { cause: error });
    }
    if (!response.ok) throw new VoiceError('PROVIDER_FAILED', `Transcription provider returned HTTP ${response.status}.`);
    const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
    if (contentType.includes('application/x-ndjson')) {
      yield* parseEventStream(response, request.requestId, request.signal);
      return;
    }
    let result: unknown;
    try { result = await response.json(); }
    catch (error) { throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription provider returned invalid JSON.', { cause: error }); }
    if (!Value.Check(VoiceTranscriptSchema, result) || result.requestId !== request.requestId) {
      throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription response did not match the Voice v1 contract.');
    }
    yield {
      version: '1', type: 'transcription.completed', requestId: result.requestId, text: result.text,
      ...(result.locale ? { locale: result.locale } : {}),
      ...(result.confidence !== undefined ? { confidence: result.confidence } : {}),
    };
  }

  async #headers(base: HeadersInit): Promise<Headers> {
    const headers = new Headers(base);
    if (this.#authorizationHeaders) {
      try { new Headers(await this.#authorizationHeaders()).forEach((value, key) => headers.set(key, value)); }
      catch { throw new VoiceError('PROVIDER_FAILED', 'Server authorization could not be loaded.'); }
    }
    return headers;
  }
}

export class FetchVoiceSynthesisProvider implements VoiceSynthesisProvider {
  readonly #endpoint: URL;
  readonly #fetch: typeof fetch;
  readonly #authorizationHeaders: (() => HeadersInit | Promise<HeadersInit>) | undefined;

  constructor(options: FetchSynthesisOptions) {
    assertServerRuntime();
    this.#endpoint = validateEndpoint(options.endpoint);
    this.#fetch = options.fetch ?? fetch;
    this.#authorizationHeaders = options.authorizationHeaders;
  }

  async *synthesize(request: SynthesisProviderRequest): AsyncGenerator<VoiceAudioChunk> {
    const { signal, ...payload } = request;
    if (!Value.Check(VoiceSynthesisRequestSchema, payload)) throw new VoiceError('INVALID_REQUEST', 'Synthesis request did not match Voice v1.');
    let response: Response;
    try {
      response = await this.#fetch(this.#endpoint, {
        method: 'POST', signal, body: JSON.stringify(payload),
        headers: await this.#headers({ 'Content-Type': 'application/json', Accept: 'audio/*' }),
      });
    } catch (error) {
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Synthesis request was cancelled.', { cause: error });
      throw new VoiceError('PROVIDER_FAILED', 'Synthesis provider request failed.', { cause: error });
    }
    if (!response.ok) throw new VoiceError('PROVIDER_FAILED', `Synthesis provider returned HTTP ${response.status}.`);
    const mimeType = response.headers.get('content-type')?.trim();
    if (!mimeType?.toLowerCase().startsWith('audio/')) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Synthesis response did not contain an audio media type.');
    if (!response.body) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Synthesis response has no streaming body.');
    const reader = response.body.getReader();
    const cancelRead = (): void => { void reader.cancel().catch(() => { /* Body may already be closed. */ }); };
    const onAbort = (): void => cancelRead();
    if (signal.aborted) onAbort();
    else signal.addEventListener('abort', onAbort, { once: true });
    let sequence = 0;
    let complete = false;
    try {
      while (true) {
        if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Synthesis request was cancelled.');
        const next = await reader.read();
        // Cancelling a pending read resolves it as done; surface cancellation instead of silent completion.
        if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Synthesis request was cancelled.');
        if (next.done) { complete = true; return; }
        const bytes = next.value;
        for (let offset = 0; offset < bytes.byteLength; offset += 2 * 1024 * 1024) {
          yield {
            version: '1', sequence, mimeType,
            bytes: bytes.slice(offset, Math.min(bytes.byteLength, offset + 2 * 1024 * 1024)),
          };
          sequence += 1;
        }
      }
    } catch (error) {
      if (error instanceof VoiceError) throw error;
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Synthesis stream was cancelled.', { cause: error });
      throw new VoiceError('PROVIDER_FAILED', 'Synthesis audio stream failed.', { cause: error });
    } finally {
      signal.removeEventListener('abort', onAbort);
      if (!complete) { try { await reader.cancel(); } catch { /* The response is already failing or cancelled. */ } }
      try { reader.releaseLock(); } catch { /* The reader may already be released. */ }
    }
  }

  async #headers(base: HeadersInit): Promise<Headers> {
    const headers = new Headers(base);
    if (this.#authorizationHeaders) {
      try { new Headers(await this.#authorizationHeaders()).forEach((value, key) => headers.set(key, value)); }
      catch { throw new VoiceError('PROVIDER_FAILED', 'Server authorization could not be loaded.'); }
    }
    return headers;
  }
}

async function* parseEventStream(response: Response, requestId: string, signal: AbortSignal): AsyncGenerator<VoiceRecognitionEvent> {
  if (!response.body) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription stream body is missing.');
  const reader = response.body.getReader();
  const cancelRead = (): void => { void reader.cancel().catch(() => { /* Body may already be closed. */ }); };
  const onAbort = (): void => cancelRead();
  if (signal.aborted) onAbort();
  else signal.addEventListener('abort', onAbort, { once: true });
  const decoder = new TextDecoder();
  let pending = '';
  let finalEvent = false;
  let complete = false;
  let expectedPartialSequence = 0;
  const parseLine = (line: string): VoiceRecognitionEvent | undefined => {
    if (!line.trim()) return undefined;
    let raw: unknown;
    try { raw = JSON.parse(line); }
    catch (error) { throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription stream contains invalid JSON.', { cause: error }); }
    if (!Value.Check(VoiceRecognitionEventSchema, raw) || raw.requestId !== requestId || finalEvent
      || (raw.type === 'transcription.partial' && raw.sequence !== expectedPartialSequence)) {
      throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription stream event failed Voice v1 validation.');
    }
    if (raw.type === 'transcription.partial') expectedPartialSequence += 1;
    if (raw.type === 'transcription.completed') finalEvent = true;
    return raw;
  };
  try {
    while (true) {
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Transcription stream was cancelled.');
      const next = await reader.read();
      // Cancelling a pending read resolves it as done; surface cancellation instead of silent completion.
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Transcription stream was cancelled.');
      if (next.done) { complete = true; break; }
      pending += decoder.decode(next.value, { stream: true });
      let newline = pending.indexOf('\n');
      while (newline >= 0) {
        const line = pending.slice(0, newline).replace(/\r$/u, '');
        pending = pending.slice(newline + 1);
        const event = parseLine(line);
        if (event) yield event;
        newline = pending.indexOf('\n');
      }
      if (pending.length > 32_000) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription stream line exceeds the size limit.');
    }
    pending += decoder.decode();
    const last = parseLine(pending);
    if (last) yield last;
    if (!finalEvent) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription stream ended without a final event.');
  } catch (error) {
    if (error instanceof VoiceError) throw error;
    if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Transcription stream was cancelled.', { cause: error });
    throw new VoiceError('PROVIDER_FAILED', 'Transcription event stream failed.', { cause: error });
  } finally {
    signal.removeEventListener('abort', onAbort);
    if (!complete) { try { await reader.cancel(); } catch { /* The response is already failing or cancelled. */ } }
    try { reader.releaseLock(); } catch { /* The reader may already be released. */ }
  }
}

function validateEndpoint(value: string | URL): URL {
  let endpoint: URL;
  try { endpoint = new URL(value); }
  catch (error) { throw new TypeError('Voice provider endpoint must be an absolute HTTP(S) URL.', { cause: error }); }
  if (!['https:', 'http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
    throw new TypeError('Voice provider endpoint must not embed credentials and must use HTTP(S).');
  }
  return endpoint;
}

function assertServerRuntime(): void {
  if (typeof window !== 'undefined') throw new VoiceError('INVALID_REQUEST', 'Server voice providers cannot run in a browser.');
}
