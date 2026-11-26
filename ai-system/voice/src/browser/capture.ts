import { Value } from 'typebox/value';
import { calculateRms, VoiceActivityDetector, type VoiceActivityOptions } from '../vad.js';
import { VoiceError } from '../errors.js';
import { VoiceActivityEventSchema, type VoiceActivityEvent, type VoiceAudioChunk } from '../contracts.js';
import type { VoiceCapture, VoiceCaptureOptions, VoiceCaptureProvider } from '../providers.js';
import { AsyncQueue } from './queue.js';

interface BlobDataPort {
  readonly size: number;
  readonly type: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

interface MediaRecorderPort {
  readonly state: 'inactive' | 'recording' | 'paused';
  readonly mimeType: string;
  onData(listener: (data: BlobDataPort) => void): () => void;
  onError(listener: (error: unknown) => void): () => void;
  onStop(listener: () => void): () => void;
  start(timesliceMs: number): void;
  stop(): void;
}

export interface BrowserCapturePlatform {
  getUserMedia(): Promise<MediaStream>;
  createRecorder(stream: MediaStream, mimeType?: string): MediaRecorderPort;
  monitorActivity?(stream: MediaStream, options: VoiceActivityOptions, listener: (event: VoiceActivityEvent) => void): (() => void) | Promise<() => void>;
  now(): number;
}

export class BrowserAudioCapture implements VoiceCaptureProvider {
  readonly #platform: BrowserCapturePlatform;
  readonly #vadOptions: VoiceActivityOptions;
  readonly #maxAudioBytes: number;

  constructor(options: {
    readonly platform?: BrowserCapturePlatform;
    readonly vad?: VoiceActivityOptions;
    readonly maxAudioBytes?: number;
  } = {}) {
    this.#platform = options.platform ?? new NativeBrowserCapturePlatform();
    this.#vadOptions = options.vad ?? { threshold: 0.035, holdMs: 360, minSpeechMs: 100 };
    new VoiceActivityDetector(this.#vadOptions);
    this.#maxAudioBytes = options.maxAudioBytes ?? 25 * 1024 * 1024;
    if (!Number.isSafeInteger(this.#maxAudioBytes) || this.#maxAudioBytes < 1 || this.#maxAudioBytes > 250 * 1024 * 1024) {
      throw new TypeError('Microphone audio limit is invalid.');
    }
  }

  async start(options: VoiceCaptureOptions): Promise<VoiceCapture> {
    if (options.signal.aborted) throw new VoiceError('REQUEST_CANCELLED', 'Microphone recording was cancelled.');
    let stream: MediaStream;
    try { stream = await this.#platform.getUserMedia(); }
    catch (error) {
      const code = error && typeof error === 'object' && 'name' in error && error.name === 'NotAllowedError'
        ? 'PERMISSION_DENIED' : 'DEVICE_UNAVAILABLE';
      throw new VoiceError(code, code === 'PERMISSION_DENIED' ? 'Microphone permission was denied.' : 'Microphone is unavailable.', { cause: error });
    }
    let recorder: MediaRecorderPort;
    try { recorder = this.#platform.createRecorder(stream, options.mimeType); }
    catch (error) {
      for (const track of stream.getTracks()) track.stop();
      throw new VoiceError('DEVICE_UNAVAILABLE', 'The browser cannot record the selected audio format.', { cause: error });
    }
    if (options.signal.aborted) {
      for (const track of stream.getTracks()) track.stop();
      throw new VoiceError('REQUEST_CANCELLED', 'Microphone recording was cancelled.');
    }

    const audioQueue = new AsyncQueue<VoiceAudioChunk>();
    const activityQueue = new AsyncQueue<VoiceActivityEvent>();
    let closed = false;
    let totalBytes = 0;
    let sequence = 0;
    let previousChunkAt = this.#platform.now();
    let pendingData = Promise.resolve();
    let stopResolve: (() => void) | undefined;
    const stopped = new Promise<void>((resolve) => { stopResolve = resolve; });
    const release = (): void => {
      if (closed) return;
      closed = true;
      unbindData(); unbindError(); unbindStop();
      options.signal.removeEventListener('abort', onAbort);
      try { stopMeter(); } catch { /* The recorder and tracks still need releasing. */ }
      for (const track of stream.getTracks()) track.stop();
      audioQueue.close(); activityQueue.close();
    };
    const fail = (error: unknown): void => {
      if (closed) return;
      const voiceError = error instanceof VoiceError ? error : new VoiceError('DEVICE_UNAVAILABLE', 'Microphone capture failed.', { cause: error });
      closed = true;
      unbindData(); unbindError(); unbindStop();
      options.signal.removeEventListener('abort', onAbort);
      try { stopMeter(); } catch { /* Preserve the primary capture failure. */ }
      try { if (recorder.state !== 'inactive') recorder.stop(); } catch { /* Release tracks below. */ }
      for (const track of stream.getTracks()) track.stop();
      audioQueue.close(voiceError); activityQueue.close(voiceError);
      stopResolve?.();
    };
    let stopMeter = (): void => {};
    const onData = (blob: BlobDataPort): void => {
      pendingData = pendingData.then(async () => {
        if (closed || blob.size === 0) return;
        totalBytes += blob.size;
        if (totalBytes > this.#maxAudioBytes || blob.size > 4 * 1024 * 1024) {
          throw new VoiceError('AUDIO_TOO_LARGE', 'Microphone recording exceeded its audio limit.');
        }
        const data = new Uint8Array(await blob.arrayBuffer());
        const mimeType = blob.type || recorder.mimeType || options.mimeType || 'audio/webm';
        const now = this.#platform.now();
        const chunk: VoiceAudioChunk = {
          version: '1', sequence, mimeType, bytes: data,
          durationMs: Math.max(0, now - previousChunkAt),
        };
        sequence += 1;
        previousChunkAt = now;
        audioQueue.push(chunk);
      }).catch((error: unknown) => fail(error));
    };
    const onError = (error: unknown): void => fail(error);
    const onStop = (): void => {
      void pendingData.then(() => {
        if (!closed) release();
        stopResolve?.();
      }, (error: unknown) => { fail(error); stopResolve?.(); });
    };
    const onAbort = (): void => {
      if (closed) return;
      const cancelled = new VoiceError('REQUEST_CANCELLED', 'Microphone recording was cancelled.');
      fail(cancelled);
    };
    const unbindData = recorder.onData(onData);
    const unbindError = recorder.onError(onError);
    const unbindStop = recorder.onStop(onStop);
    // Register cancellation before the awaited monitor setup so an abort during setup is never missed.
    options.signal.addEventListener('abort', onAbort, { once: true });
    try {
      stopMeter = await this.#platform.monitorActivity?.(stream, this.#vadOptions, (event) => {
        if (!Value.Check(VoiceActivityEventSchema, event)) fail(new VoiceError('INVALID_PROVIDER_OUTPUT', 'Voice activity event is malformed.'));
        else activityQueue.push(event);
      }) ?? (() => {});
    }
    catch { stopMeter = () => {}; }
    if (options.signal.aborted) {
      try { stopMeter(); } catch { /* Tracks and queues are released by fail(). */ }
      const cancelled = new VoiceError('REQUEST_CANCELLED', 'Microphone recording was cancelled.');
      fail(cancelled);
      throw cancelled;
    }
    try { recorder.start(options.timesliceMs ?? 250); }
    catch (error) { fail(error); throw new VoiceError('DEVICE_UNAVAILABLE', 'Microphone recording could not start.', { cause: error }); }

    const capture: VoiceCapture = {
      audio: this.#audioStream(audioQueue, () => cancelInternal()),
      activity: activityQueue,
      stop: async () => {
        if (closed) return;
        if (recorder.state === 'inactive') { release(); return; }
        try { recorder.stop(); }
        catch (error) {
          fail(error);
          throw new VoiceError('DEVICE_UNAVAILABLE', 'Microphone recording could not be stopped.', { cause: error });
        }
        await waitForStop(stopped);
      },
      cancel: async () => { await cancelInternal(); },
    };
    const cancelInternal = async (): Promise<void> => {
      if (closed) return;
      try {
        if (recorder.state !== 'inactive') { recorder.stop(); await waitForStop(stopped); }
        else release();
      } catch { release(); }
    };
    return capture;
  }

  async *#audioStream(queue: AsyncQueue<VoiceAudioChunk>, cancel: () => Promise<void>): AsyncGenerator<VoiceAudioChunk> {
    let done = false;
    try {
      for await (const item of queue) yield item;
      done = true;
    } finally {
      if (!done) await cancel();
    }
  }
}

class NativeBrowserCapturePlatform implements BrowserCapturePlatform {
  async getUserMedia(): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('getUserMedia is unavailable');
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  }

  createRecorder(stream: MediaStream, mimeType?: string): MediaRecorderPort {
    const options = mimeType ? { mimeType } : undefined;
    const recorder = new MediaRecorder(stream, options);
    return {
      get state() { return recorder.state; },
      get mimeType() { return recorder.mimeType; },
      onData(listener) {
        const handler = (event: BlobEvent): void => listener(event.data);
        recorder.addEventListener('dataavailable', handler);
        return () => recorder.removeEventListener('dataavailable', handler);
      },
      onError(listener) {
        const handler = (event: Event): void => listener(event);
        recorder.addEventListener('error', handler);
        return () => recorder.removeEventListener('error', handler);
      },
      onStop(listener) {
        recorder.addEventListener('stop', listener);
        return () => recorder.removeEventListener('stop', listener);
      },
      start(timesliceMs) { recorder.start(timesliceMs); },
      stop() { recorder.stop(); },
    };
  }

  now(): number { return performance.now(); }

  async monitorActivity(stream: MediaStream, options: VoiceActivityOptions, listener: (event: VoiceActivityEvent) => void): Promise<() => void> {
    const context = new AudioContext();
    try {
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      await context.resume();
      const samples = new Float32Array(analyser.fftSize);
      const detector = new VoiceActivityDetector(options);
      const interval = globalThis.setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const event = detector.update(calculateRms(samples), performance.now());
        if (event) listener(event);
      }, 20);
      return () => {
        clearInterval(interval);
        source.disconnect(); analyser.disconnect();
        void context.close();
      };
    } catch (error) {
      void context.close();
      throw error;
    }
  }
}

async function waitForStop(stopped: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      stopped,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new VoiceError('DEVICE_UNAVAILABLE', 'Microphone did not stop in time.')), 3_000);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
