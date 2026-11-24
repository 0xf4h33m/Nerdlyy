import { Value } from 'typebox/value';
import {
  VoiceRecognitionEventSchema, VoiceRecognitionRequestSchema, VoiceSessionEventSchema,
  VoiceSynthesisRequestSchema, VoiceTranscriptSchema,
  type VoiceAudioChunk, type VoiceRecognitionEvent, type VoiceRecognitionRequest,
  type VoiceSessionEvent, type VoiceState, type VoiceSynthesisRequest, type VoiceTranscript,
} from './contracts.js';
import { abortableIterable, abortablePromise, boundedAudioChunks, throwIfAborted } from './audio.js';
import { VoiceError } from './errors.js';
import type { VoiceCapture, VoiceCaptureOptions, VoiceProviderPorts } from './providers.js';

interface ActiveOperation {
  readonly id: number;
  readonly controller: AbortController;
  readonly externalSignal?: AbortSignal;
  readonly onExternalAbort?: () => void;
  readonly onControllerAbort: () => void;
}

export interface VoiceSessionOptions {
  readonly sessionId: string;
  readonly providers: VoiceProviderPorts;
  readonly maxAudioBytes?: number;
}

export interface RecognitionOptions extends Omit<VoiceRecognitionRequest, 'version'> {
  readonly signal?: AbortSignal;
}

export interface SynthesisOptions {
  readonly signal?: AbortSignal;
  readonly maxAudioBytes?: number;
}

export class VoiceSession {
  readonly #sessionId: string;
  readonly #providers: VoiceProviderPorts;
  readonly #maxAudioBytes: number;
  readonly #listeners = new Set<(event: VoiceSessionEvent) => void>();
  #state: VoiceState = 'idle';
  #nextOperationId = 0;
  #active: ActiveOperation | undefined;
  #capture: VoiceCapture | undefined;

  constructor(options: VoiceSessionOptions) {
    if (!options.sessionId || options.sessionId.length > 128) throw new TypeError('Voice session ID is invalid.');
    this.#sessionId = options.sessionId;
    this.#providers = options.providers;
    this.#maxAudioBytes = options.maxAudioBytes ?? 25 * 1024 * 1024;
    if (!Number.isSafeInteger(this.#maxAudioBytes) || this.#maxAudioBytes < 1 || this.#maxAudioBytes > 250 * 1024 * 1024) {
      throw new TypeError('Voice audio limit is invalid.');
    }
  }

  get state(): VoiceState { return this.#state; }

  subscribe(listener: (event: VoiceSessionEvent) => void): () => void {
    if (typeof listener !== 'function') throw new TypeError('Voice event listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async startCapture(options: Omit<VoiceCaptureOptions, 'signal'> & { readonly signal?: AbortSignal }): Promise<VoiceCapture> {
    const provider = this.#providers.capture;
    if (!provider) throw new VoiceError('DEVICE_UNAVAILABLE', 'No audio capture adapter is configured.');
    if (!/^[A-Za-z0-9._:-]{1,128}$/.test(options.requestId)
      || (options.timesliceMs !== undefined && (!Number.isSafeInteger(options.timesliceMs) || options.timesliceMs < 40 || options.timesliceMs > 2_000))) {
      throw new VoiceError('INVALID_REQUEST', 'Audio capture options are invalid.');
    }
    const operation = this.#begin('capturing', options.signal);
    try {
      const capture = await provider.start({ ...options, signal: operation.controller.signal });
      if (operation.controller.signal.aborted || this.#active?.id !== operation.id) {
        await capture.cancel();
        throw new VoiceError('REQUEST_CANCELLED', 'Audio capture was cancelled before it started.');
      }
      this.#capture = capture;
      return {
        audio: this.#captureAudio(operation, capture),
        activity: capture.activity,
        stop: async () => {
          try { await capture.stop(); this.#finish(operation, 'idle'); }
          catch (error) { this.#fail(operation, 'PROVIDER_FAILED'); throw error; }
        },
        cancel: async () => {
          try { await capture.cancel(); this.#finish(operation, 'interrupted'); }
          catch (error) { this.#fail(operation, 'PROVIDER_FAILED'); throw error; }
        },
      };
    } catch (error) {
      this.#fail(operation, error instanceof VoiceError ? error.code : 'DEVICE_UNAVAILABLE');
      if (error instanceof VoiceError) throw error;
      throw new VoiceError('DEVICE_UNAVAILABLE', 'Audio capture could not be started.', { cause: error });
    }
  }

  async transcribe(audio: AsyncIterable<VoiceAudioChunk>, options: RecognitionOptions): Promise<VoiceTranscript> {
    const provider = this.#providers.recognition;
    if (!provider) throw new VoiceError('PROVIDER_FAILED', 'No speech recognition provider is configured.');
    const request = { version: '1', requestId: options.requestId, ...(options.locale ? { locale: options.locale } : {}) };
    if (!Value.Check(VoiceRecognitionRequestSchema, request)) throw new VoiceError('INVALID_REQUEST', 'Transcription request is invalid.');
    const operation = this.#begin('recognizing', options.signal);
    let expectedPartialSequence = 0;
    let completed: VoiceTranscript | undefined;
    try {
      throwIfAborted(operation.controller.signal);
      const output = provider.recognize({
        ...request,
        audio: boundedAudioChunks(audio, { maxBytes: this.#maxAudioBytes, signal: operation.controller.signal }),
        signal: operation.controller.signal,
      });
      for await (const raw of abortableIterable(output, operation.controller.signal)) {
        if (completed || !Value.Check(VoiceRecognitionEventSchema, raw) || raw.requestId !== request.requestId) {
          throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Speech recognition provider emitted an invalid event.');
        }
        const event = raw as VoiceRecognitionEvent;
        if (event.type === 'transcription.partial') {
          if (event.sequence !== expectedPartialSequence) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Transcription partial sequence is invalid.');
          const text = event.text.replace(/\r\n?/gu, '\n').normalize('NFC').trim();
          if (!text) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Speech recognition emitted a blank partial.');
          expectedPartialSequence += 1;
          this.#emit({ ...event, text });
        } else {
          const text = event.text.replace(/\r\n?/gu, '\n').normalize('NFC').trim();
          if (!text) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Speech recognition returned blank text.');
          const transcript = {
            version: '1', requestId: event.requestId, text,
            ...(event.locale ? { locale: event.locale } : {}),
            ...(event.confidence !== undefined ? { confidence: event.confidence } : {}),
          };
          if (!Value.Check(VoiceTranscriptSchema, transcript)) {
            throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Final transcript failed Voice v1 validation.');
          }
          completed = transcript;
          this.#emit({ ...event, text });
        }
      }
      if (!completed) throw new VoiceError('INVALID_PROVIDER_OUTPUT', 'Speech recognition ended without a final transcript.');
      this.#finish(operation, 'idle');
      return completed;
    } catch (error) {
      this.#fail(operation, this.#errorCode(error));
      throw this.#wrapError(error, 'Speech recognition failed.');
    } finally {
      this.#releaseExternalSignal(operation);
    }
  }

  synthesize(request: VoiceSynthesisRequest, options: SynthesisOptions = {}): AsyncGenerator<VoiceAudioChunk> {
    const provider = this.#providers.synthesis;
    if (!provider) throw new VoiceError('PROVIDER_FAILED', 'No speech synthesis provider is configured.');
    if (!Value.Check(VoiceSynthesisRequestSchema, request) || !request.text.trim()) {
      throw new VoiceError('INVALID_REQUEST', 'Speech synthesis request is invalid.');
    }
    let operation: ActiveOperation | undefined;
    const generator = this.#streamSynthesis(request, options, (started) => { operation = started; });
    const iterator = {
      [Symbol.asyncIterator]() { return this; },
      next: (value?: undefined) => generator.next(value),
      return: (value?: unknown) => {
        operation?.controller.abort();
        return generator.return(value as never);
      },
      throw: (error?: unknown) => generator.throw(error),
    };
    return iterator as unknown as AsyncGenerator<VoiceAudioChunk>;
  }

  async *#streamSynthesis(
    request: VoiceSynthesisRequest,
    options: SynthesisOptions,
    onStart: (operation: ActiveOperation) => void,
  ): AsyncGenerator<VoiceAudioChunk> {
    const provider = this.#providers.synthesis;
    if (!provider) throw new VoiceError('PROVIDER_FAILED', 'No speech synthesis provider is configured.');
    const operation = this.#begin('synthesizing', options.signal);
    onStart(operation);
    const normalized = { ...request, text: request.text.replace(/\r\n?/gu, '\n').normalize('NFC').trim() };
    try {
      throwIfAborted(operation.controller.signal);
      const source = provider.synthesize({ ...normalized, signal: operation.controller.signal });
      for await (const chunk of boundedAudioChunks(
        abortableIterable(source, operation.controller.signal),
        { maxBytes: options.maxAudioBytes ?? this.#maxAudioBytes, signal: operation.controller.signal },
      )) yield chunk;
      this.#finish(operation, 'idle');
    } catch (error) {
      this.#fail(operation, this.#errorCode(error), request.requestId);
      throw this.#wrapError(error, 'Speech synthesis failed.');
    } finally {
      if (this.#active?.id === operation.id) operation.controller.abort();
      this.#releaseExternalSignal(operation);
    }
  }

  async play(audio: AsyncIterable<VoiceAudioChunk>, options: SynthesisOptions = {}): Promise<void> {
    const provider = this.#providers.playback;
    if (!provider) throw new VoiceError('PLAYBACK_FAILED', 'No audio playback adapter is configured.');
    const operation = this.#begin('playing', options.signal);
    try {
      await abortablePromise(provider.play(
        boundedAudioChunks(abortableIterable(audio, operation.controller.signal), {
          maxBytes: options.maxAudioBytes ?? this.#maxAudioBytes, signal: operation.controller.signal,
        }),
        { signal: operation.controller.signal },
      ), operation.controller.signal);
      this.#finish(operation, 'idle');
    } catch (error) {
      this.#fail(operation, this.#errorCode(error));
      throw this.#wrapError(error, 'Audio playback failed.', 'PLAYBACK_FAILED');
    } finally {
      this.#releaseExternalSignal(operation);
    }
  }

  async interrupt(): Promise<void> {
    const active = this.#active;
    if (!active) return;
    const capture = this.#capture;
    active.controller.abort();
    this.#releaseExternalSignal(active);
    try { await capture?.cancel(); } catch { /* Preserve the interruption and release the session. */ }
    this.#capture = undefined;
    if (this.#state !== 'interrupted') this.#setState('interrupted');
  }

  async close(): Promise<void> {
    if (this.#state === 'closed') return;
    await this.interrupt();
    this.#setState('closed');
    this.#listeners.clear();
  }

  async *#captureAudio(operation: ActiveOperation, capture: VoiceCapture): AsyncGenerator<VoiceAudioChunk> {
    try {
      yield* boundedAudioChunks(capture.audio, { maxBytes: this.#maxAudioBytes, signal: operation.controller.signal });
      this.#finish(operation, 'idle');
    } catch (error) {
      this.#fail(operation, this.#errorCode(error));
      throw this.#wrapError(error, 'Microphone audio capture failed.', 'DEVICE_UNAVAILABLE');
    } finally {
      if (this.#active?.id === operation.id) {
        operation.controller.abort();
        try { await capture.cancel(); } catch { /* Release the session even if device cleanup fails. */ }
        this.#finish(operation, 'interrupted');
      }
    }
  }

  #begin(state: VoiceState, externalSignal?: AbortSignal): ActiveOperation {
    if (this.#state === 'closed') throw new VoiceError('SESSION_CLOSED', 'Voice session is closed.');
    if (this.#active) throw new VoiceError('SESSION_BUSY', 'Another voice operation is active.');
    const controller = new AbortController();
    const onExternalAbort = externalSignal ? (): void => controller.abort() : undefined;
    if (externalSignal?.aborted) controller.abort();
    else if (externalSignal && onExternalAbort) externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    const operation: ActiveOperation = {
      id: ++this.#nextOperationId,
      controller,
      ...(externalSignal ? { externalSignal } : {}),
      ...(onExternalAbort ? { onExternalAbort } : {}),
      onControllerAbort: () => {
        if (this.#active?.id !== operation.id) return;
        this.#active = undefined;
        this.#capture = undefined;
        this.#releaseExternalSignal(operation);
        this.#providers.playback?.stop();
        this.#setState('interrupted');
      },
    };
    this.#active = operation;
    controller.signal.addEventListener('abort', operation.onControllerAbort, { once: true });
    this.#setState(state);
    if (controller.signal.aborted) operation.onControllerAbort();
    return operation;
  }

  #finish(operation: ActiveOperation, state: VoiceState): void {
    if (this.#active?.id !== operation.id) return;
    this.#active = undefined;
    this.#capture = undefined;
    this.#releaseExternalSignal(operation);
    this.#setState(state);
  }

  #fail(operation: ActiveOperation, code: string, requestId?: string): void {
    if (this.#active?.id !== operation.id) return;
    this.#active = undefined;
    this.#capture = undefined;
    this.#releaseExternalSignal(operation);
    this.#setState(operation.controller.signal.aborted ? 'interrupted' : 'failed');
    this.#emit({ version: '1', type: 'voice.error', sessionId: this.#sessionId, code, ...(requestId ? { requestId } : {}) });
  }

  #setState(state: VoiceState): void {
    this.#state = state;
    this.#emit({ version: '1', type: 'voice.state', sessionId: this.#sessionId, state });
  }

  #emit(event: VoiceSessionEvent): void {
    if (!Value.Check(VoiceSessionEventSchema, event)) return;
    for (const listener of this.#listeners) {
      try { listener(event); } catch { /* Observer failures cannot break audio operations. */ }
    }
  }

  #errorCode(error: unknown): string {
    return error instanceof VoiceError ? error.code : 'PROVIDER_FAILED';
  }

  #wrapError(error: unknown, message: string, fallback: VoiceError['code'] = 'PROVIDER_FAILED'): VoiceError {
    if (error instanceof VoiceError) return error;
    return new VoiceError(fallback, message, { cause: error });
  }

  #releaseExternalSignal(operation: ActiveOperation): void {
    operation.controller.signal.removeEventListener('abort', operation.onControllerAbort);
    if (operation.externalSignal && operation.onExternalAbort) {
      operation.externalSignal.removeEventListener('abort', operation.onExternalAbort);
    }
  }
}

export function createVoiceSession(options: VoiceSessionOptions): VoiceSession {
  return new VoiceSession(options);
}
