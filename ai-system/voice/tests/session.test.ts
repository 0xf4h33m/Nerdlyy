import { describe, expect, it, vi } from 'vitest';
import { VoiceError } from '../src/errors.js';
import { createVoiceSession } from '../src/session.js';
import type { VoiceAudioChunk, VoiceRecognitionEvent } from '../src/contracts.js';

const audioChunk: VoiceAudioChunk = {
  version: '1', sequence: 0, mimeType: 'audio/webm;codecs=opus', bytes: new Uint8Array([1, 2, 3]),
};

async function* audioSource() { yield audioChunk; }

describe('VoiceSession', () => {
  it('validates input audio, streams partial transcripts, and returns Brain-ready text metadata', async () => {
    const events: string[] = [];
    const session = createVoiceSession({
      sessionId: 'session-1',
      providers: {
        recognition: {
          async *recognize(request) {
            for await (const chunk of request.audio) expect(chunk.bytes).toEqual(audioChunk.bytes);
            yield { version: '1', type: 'transcription.partial', requestId: request.requestId, sequence: 0, text: 'What is 2' };
            yield { version: '1', type: 'transcription.completed', requestId: request.requestId, text: '  Cafe\u0301?\r\n ', locale: 'en-US', confidence: 0.98 };
          },
        },
      },
    });
    session.subscribe((event) => events.push(event.type === 'voice.state' ? event.state : event.type));
    const result = await session.transcribe(audioSource(), { requestId: 'req-1', locale: 'en-US' });
    expect(result).toEqual({ version: '1', requestId: 'req-1', text: 'Café?', locale: 'en-US', confidence: 0.98 });
    expect(events).toEqual(['recognizing', 'transcription.partial', 'transcription.completed', 'idle']);
    expect(session.state).toBe('idle');
  });

  it('rejects invalid audio sequence and malformed provider events', async () => {
    const session = createVoiceSession({
      sessionId: 's', providers: {
        recognition: { async *recognize() { yield { version: '1', type: 'transcription.completed', requestId: 'bad', text: 'x' } as VoiceRecognitionEvent; } },
      },
    });
    await expect(session.transcribe(audioSource(), { requestId: 'req-2' })).rejects.toMatchObject({ code: 'INVALID_PROVIDER_OUTPUT' });
    expect(session.state).toBe('failed');

    const badSource = async function* () { yield { ...audioChunk, sequence: 3 }; };
    const another = createVoiceSession({
      sessionId: 's2', providers: {
        recognition: { async *recognize({ audio, requestId }) {
          for await (const chunk of audio) { if (chunk.bytes.byteLength === 0) throw new Error('empty'); }
          yield { version: '1', type: 'transcription.partial', requestId, sequence: 0, text: 'no final' };
        } },
      },
    });
    await expect(another.transcribe(badSource(), { requestId: 'req-3' })).rejects.toMatchObject({ code: 'INVALID_AUDIO' });
  });

  it('cancels a non-cooperative provider promptly and allows a later operation', async () => {
    const session = createVoiceSession({
      sessionId: 's3', providers: {
        recognition: {
          async *recognize(): AsyncGenerator<VoiceRecognitionEvent> {
            await new Promise<void>(() => {});
            yield { version: '1', type: 'transcription.completed', requestId: 'req-4', text: 'never' };
          },
        },
      },
    });
    const pending = session.transcribe(audioSource(), { requestId: 'req-4' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    await session.interrupt();
    await expect(pending).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(session.state).toBe('interrupted');
    await session.close();
    expect(session.state).toBe('closed');
    await expect(session.transcribe(audioSource(), { requestId: 'req-5' })).rejects.toBeInstanceOf(VoiceError);
  });

  it('streams synthesis chunks in sequence and releases state if the consumer stops early', async () => {
    const first = { ...audioChunk, bytes: new Uint8Array([1]) };
    const second = { ...audioChunk, sequence: 1, bytes: new Uint8Array([2]) };
    const provider = vi.fn(async function* (request: { signal: AbortSignal }) {
      expect(request.signal.aborted).toBe(false);
      yield first; yield second;
    });
    const session = createVoiceSession({ sessionId: 's4', providers: { synthesis: { synthesize: provider } } });
    const stream = session.synthesize({ version: '1', requestId: 'req-6', text: 'Explain gravity.' });
    expect(await stream.next()).toMatchObject({ done: false, value: first });
    await stream.return(undefined);
    expect(session.state).toBe('interrupted');
  });

  it('lets an early synthesis consumer return cancel a provider that is waiting for another chunk', async () => {
    const session = createVoiceSession({
      sessionId: 's4b', providers: {
        synthesis: {
          async *synthesize(): AsyncGenerator<VoiceAudioChunk> {
            yield audioChunk;
            await new Promise<void>(() => {});
            yield { ...audioChunk, sequence: 1 };
          },
        },
      },
    });
    const stream = session.synthesize({ version: '1', requestId: 'req-6b', text: 'Speak slowly.' });
    await stream.next();
    const result = await Promise.race([
      stream.return(undefined),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('return timed out')), 100)),
    ]);
    expect(result.done).toBe(true);
    expect(session.state).toBe('interrupted');
  });

  it('rejects overlapping work and safely contains observer failures', async () => {
    let release: (() => void) | undefined;
    const session = createVoiceSession({
      sessionId: 's5', providers: {
        recognition: { async *recognize() { await new Promise<void>((resolve) => { release = resolve; }); yield { version: '1', type: 'transcription.completed', requestId: 'req-7', text: 'done' }; } },
      },
    });
    session.subscribe(() => { throw new Error('observer'); });
    const pending = session.transcribe(audioSource(), { requestId: 'req-7' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    await expect(session.transcribe(audioSource(), { requestId: 'req-8' })).rejects.toMatchObject({ code: 'SESSION_BUSY' });
    release?.();
    await expect(pending).resolves.toMatchObject({ text: 'done' });
  });

  it('manages microphone session start, stop, and audio stream lifecycle', async () => {
    const stop = vi.fn(async () => {});
    const cancel = vi.fn(async () => {});
    const session = createVoiceSession({
      sessionId: 'capture-session', providers: {
        capture: { start: async () => ({
          audio: audioSource(),
          activity: (async function* () { yield { version: '1', type: 'voice.activity.started', atMs: 1, level: 0.2 } as const; })(),
          stop, cancel,
        }) },
      },
    });
    const capture = await session.startCapture({ requestId: 'capture-request' });
    expect(session.state).toBe('capturing');
    await capture.stop();
    expect(stop).toHaveBeenCalledOnce();
    expect(session.state).toBe('idle');
    const received = [];
    for await (const chunk of capture.audio) received.push(chunk);
    expect(received).toEqual([audioChunk]);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('interrupts playback promptly even when an injected adapter fails to settle', async () => {
    const stop = vi.fn();
    const session = createVoiceSession({
      sessionId: 'play-session', providers: {
        playback: { play: async () => new Promise<void>(() => {}), stop },
      },
    });
    const pending = session.play(audioSource());
    await new Promise((resolve) => setTimeout(resolve, 0));
    await session.interrupt();
    await expect(pending).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(stop).toHaveBeenCalledOnce();
    expect(session.state).toBe('interrupted');
  });
});
