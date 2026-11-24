import type { VoiceAudioChunk } from '../contracts.js';
import { abortableIterable, validateAudioChunk } from '../audio.js';
import { VoiceError } from '../errors.js';
import type { VoicePlaybackOptions, VoicePlaybackProvider } from '../providers.js';

export interface BrowserAudioSink {
  append(bytes: Uint8Array): Promise<void>;
  finish(): Promise<void>;
  stop(): void;
}

export interface BrowserPlaybackPlatform {
  supportsStreaming(mimeType: string): boolean;
  createSink(mimeType: string, signal: AbortSignal): Promise<BrowserAudioSink>;
  playBuffer(bytes: Uint8Array, mimeType: string, signal: AbortSignal): Promise<void>;
}

export class BrowserAudioPlayback implements VoicePlaybackProvider {
  readonly #platform: BrowserPlaybackPlatform;
  readonly #maxBufferedBytes: number;
  readonly #activeSinks = new Set<BrowserAudioSink>();

  constructor(options: { readonly platform?: BrowserPlaybackPlatform; readonly maxBufferedBytes?: number } = {}) {
    this.#platform = options.platform ?? new NativeBrowserPlaybackPlatform();
    this.#maxBufferedBytes = options.maxBufferedBytes ?? 25 * 1024 * 1024;
    if (!Number.isSafeInteger(this.#maxBufferedBytes) || this.#maxBufferedBytes < 1 || this.#maxBufferedBytes > 250 * 1024 * 1024) {
      throw new TypeError('Buffered audio limit is invalid.');
    }
  }

  async play(audio: AsyncIterable<VoiceAudioChunk>, options: VoicePlaybackOptions): Promise<void> {
    let sequence = 0;
    let totalBytes = 0;
    let mimeType: string | undefined;
    let sink: BrowserAudioSink | undefined;
    const buffered: Uint8Array[] = [];
    try {
      for await (const raw of abortableIterable(audio, options.signal)) {
        if (options.signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.');
        const chunk = validateAudioChunk(raw, sequence);
        if (mimeType !== undefined && chunk.mimeType !== mimeType) throw new VoiceError('INVALID_AUDIO', 'Playback audio format changed mid-stream.');
        mimeType = chunk.mimeType;
        totalBytes += chunk.bytes.byteLength;
        if (totalBytes > this.#maxBufferedBytes) throw new VoiceError('AUDIO_TOO_LARGE', 'Playback stream exceeds the configured buffering limit.');
        sequence += 1;
        options.onChunk?.(chunk);
        if (sink) await sink.append(chunk.bytes);
        else if (this.#platform.supportsStreaming(chunk.mimeType)) {
          sink = await this.#platform.createSink(chunk.mimeType, options.signal);
          this.#activeSinks.add(sink);
          for (const prior of buffered) await sink.append(prior);
          buffered.length = 0;
          await sink.append(chunk.bytes);
        } else buffered.push(chunk.bytes);
      }
      if (options.signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.');
      if (!mimeType || sequence === 0) throw new VoiceError('INVALID_AUDIO', 'Playback received no audio data.');
      if (sink) await sink.finish();
      else {
        const bytes = new Uint8Array(totalBytes);
        let offset = 0;
        for (const part of buffered) { bytes.set(part, offset); offset += part.byteLength; }
        await this.#platform.playBuffer(bytes, mimeType, options.signal);
      }
    } catch (error) {
      sink?.stop();
      if (error instanceof VoiceError) throw error;
      if (options.signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.', { cause: error });
      throw new VoiceError('PLAYBACK_FAILED', 'Browser audio playback failed.', { cause: error });
    } finally {
      if (sink) this.#activeSinks.delete(sink);
    }
  }

  stop(): void {
    for (const sink of this.#activeSinks) sink.stop();
    this.#activeSinks.clear();
  }
}

class NativeBrowserPlaybackPlatform implements BrowserPlaybackPlatform {
  supportsStreaming(mimeType: string): boolean {
    return typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported(mimeType);
  }

  async createSink(mimeType: string, signal: AbortSignal): Promise<BrowserAudioSink> {
    if (typeof MediaSource === 'undefined' || typeof URL.createObjectURL !== 'function') {
      throw new VoiceError('PLAYBACK_FAILED', 'Media Source playback is unavailable.');
    }
    const mediaSource = new MediaSource();
    const objectUrl = URL.createObjectURL(mediaSource);
    const audio = document.createElement('audio');
    audio.preload = 'auto';
    audio.src = objectUrl;
    let sourceBuffer: SourceBuffer | undefined;
    let stopped = false;
    let started = false;
    const cleanup = (): void => {
      if (stopped) return;
      stopped = true;
      audio.pause();
      if (sourceBuffer?.updating) { try { sourceBuffer.abort(); } catch { /* The element is still detached below. */ } }
      audio.removeAttribute('src'); audio.load();
      URL.revokeObjectURL(objectUrl);
    };
    const onAbort = (): void => cleanup();
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      await waitEvent(mediaSource, 'sourceopen', signal, 'Media Source did not open.');
      sourceBuffer = mediaSource.addSourceBuffer(mimeType);
    } catch (error) {
      cleanup();
      signal.removeEventListener('abort', onAbort);
      throw error instanceof VoiceError ? error : new VoiceError('PLAYBACK_FAILED', 'Browser rejected the streamed audio format.', { cause: error });
    }
    const append = async (bytes: Uint8Array): Promise<void> => {
      if (stopped || signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.');
      if (sourceBuffer?.updating) await waitEvent(sourceBuffer, 'updateend', signal, 'Audio buffer could not accept data.');
      sourceBuffer?.appendBuffer(bytes.slice().buffer);
      await waitEvent(sourceBuffer as SourceBuffer, 'updateend', signal, 'Audio buffer update failed.');
      if (!started) {
        started = true;
        try { await audio.play(); }
        catch (error) { throw new VoiceError('PLAYBACK_FAILED', 'Browser blocked audio playback.', { cause: error }); }
      }
    };
    return {
      append,
      finish: async () => {
        if (!started || stopped || signal.aborted) throw new VoiceError('INVALID_AUDIO', 'No playable audio was queued.');
        if (sourceBuffer?.updating) await waitEvent(sourceBuffer, 'updateend', signal, 'Audio buffer did not finish writing.');
        if (mediaSource.readyState === 'open') mediaSource.endOfStream();
        try { await waitEvent(audio, 'ended', signal, 'Audio playback did not finish.', true); }
        finally { cleanup(); signal.removeEventListener('abort', onAbort); }
      },
      stop: () => { cleanup(); signal.removeEventListener('abort', onAbort); },
    };
  }

  async playBuffer(bytes: Uint8Array, mimeType: string, signal: AbortSignal): Promise<void> {
    if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.');
    const audio = document.createElement('audio');
    const objectUrl = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: mimeType }));
    audio.preload = 'auto'; audio.src = objectUrl;
    const cleanup = (): void => { audio.pause(); audio.removeAttribute('src'); audio.load(); URL.revokeObjectURL(objectUrl); };
    const onAbort = (): void => cleanup();
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      await audio.play();
      await waitEvent(audio, 'ended', signal, 'Buffered audio playback did not finish.', true);
    } catch (error) {
      if (signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.', { cause: error });
      throw error instanceof VoiceError ? error : new VoiceError('PLAYBACK_FAILED', 'Buffered audio playback failed.', { cause: error });
    } finally {
      cleanup(); signal.removeEventListener('abort', onAbort);
    }
  }
}

function waitEvent(
  target: EventTarget,
  eventName: string,
  signal: AbortSignal,
  message: string,
  allowAlreadyEnded = false,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.')); return; }
    if (allowAlreadyEnded && target instanceof HTMLMediaElement && target.ended) { resolve(); return; }
    const cleanup = (): void => {
      target.removeEventListener(eventName, onEvent);
      target.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
    };
    const onEvent = (): void => { cleanup(); resolve(); };
    const onError = (event: Event): void => { cleanup(); reject(new VoiceError('PLAYBACK_FAILED', message, { cause: event })); };
    const onAbort = (): void => { cleanup(); reject(new VoiceError('REQUEST_CANCELLED', 'Audio playback was cancelled.')); };
    target.addEventListener(eventName, onEvent, { once: true });
    target.addEventListener('error', onError, { once: true });
    signal.addEventListener('abort', onAbort, { once: true });
  });
}
