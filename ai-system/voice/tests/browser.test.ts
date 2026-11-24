import { describe, expect, it, vi } from 'vitest';
import { BrowserAudioCapture, type BrowserCapturePlatform } from '../src/browser/capture.js';
import { BrowserAudioPlayback, type BrowserPlaybackPlatform } from '../src/browser/playback.js';
import type { VoiceAudioChunk } from '../src/contracts.js';

function makeBlob(bytes: number[], type = 'audio/webm;codecs=opus') {
  const data = new Uint8Array(bytes);
  return { size: data.length, type, arrayBuffer: async () => data.slice().buffer };
}

describe('browser audio adapters', () => {
  it('captures mic chunks, reports voice activity, and releases tracks when stopped', async () => {
    const track = { stop: vi.fn() };
    const stopMeter = vi.fn();
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    let dataListener: ((data: ReturnType<typeof makeBlob>) => void) | undefined;
    let stopListener: (() => void) | undefined;
    let state: 'inactive' | 'recording' = 'inactive';
    const activity = { version: '1', type: 'voice.activity.started', atMs: 10, level: 0.2 } as const;
    const platform: BrowserCapturePlatform = {
      getUserMedia: async () => stream,
      createRecorder: () => ({
        get state() { return state; }, mimeType: 'audio/webm;codecs=opus',
        onData(listener) { dataListener = listener; return () => { dataListener = undefined; }; },
        onError: () => () => {},
        onStop(listener) { stopListener = listener; return () => { stopListener = undefined; }; },
        start: () => { state = 'recording'; },
        stop: () => { state = 'inactive'; stopListener?.(); },
      }),
      monitorActivity: (_stream, _options, listener) => { listener(activity); return () => stopMeter(); },
      now: () => 100,
    };
    const controller = new AbortController();
    const capture = await new BrowserAudioCapture({ platform }).start({ requestId: 'capture-1', signal: controller.signal });
    dataListener?.(makeBlob([4, 5, 6]));
    const pending = (async () => { const values = []; for await (const item of capture.audio) values.push(item); return values; })();
    await capture.stop();
    await expect(pending).resolves.toMatchObject([{ sequence: 0, mimeType: 'audio/webm;codecs=opus', bytes: new Uint8Array([4, 5, 6]) }]);
    const activityEvents = [];
    for await (const item of capture.activity) activityEvents.push(item);
    expect(activityEvents).toEqual([activity]);
    expect(stopMeter).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('maps microphone permission failure to a stable Voice error', async () => {
    const platform = {
      getUserMedia: async () => { throw { name: 'NotAllowedError' }; },
      createRecorder: () => { throw new Error('unused'); },
      now: () => 0,
    } as unknown as BrowserCapturePlatform;
    const capture = new BrowserAudioCapture({ platform });
    await expect(capture.start({ requestId: 'denied', signal: new AbortController().signal }))
      .rejects.toMatchObject({ code: 'PERMISSION_DENIED' });
  });

  it('streams supported playback chunks and falls back to bounded buffering', async () => {
    const appended: number[] = [];
    const sink = { append: async (bytes: Uint8Array) => { appended.push(...bytes); }, finish: vi.fn(), stop: vi.fn() };
    const streamingPlatform: BrowserPlaybackPlatform = {
      supportsStreaming: () => true, createSink: async () => sink,
      playBuffer: async () => { throw new Error('unexpected fallback'); },
    };
    const chunks: VoiceAudioChunk[] = [
      { version: '1', sequence: 0, mimeType: 'audio/mpeg', bytes: new Uint8Array([1, 2]) },
      { version: '1', sequence: 1, mimeType: 'audio/mpeg', bytes: new Uint8Array([3]) },
    ];
    await new BrowserAudioPlayback({ platform: streamingPlatform }).play((async function* () { yield* chunks; })(), { signal: new AbortController().signal });
    expect(appended).toEqual([1, 2, 3]);
    expect(sink.finish).toHaveBeenCalledOnce();

    const buffered = vi.fn(async () => {});
    const fallback: BrowserPlaybackPlatform = {
      supportsStreaming: () => false, createSink: async () => { throw new Error('unexpected stream'); }, playBuffer: buffered,
    };
    await new BrowserAudioPlayback({ platform: fallback }).play((async function* () { yield* chunks; })(), { signal: new AbortController().signal });
    expect(buffered).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]), 'audio/mpeg', expect.any(AbortSignal));
  });
});
