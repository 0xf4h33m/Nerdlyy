import { describe, expect, it, vi } from 'vitest';
import { FetchVoiceRecognitionProvider, FetchVoiceSynthesisProvider } from '../src/server/http-providers.js';
import type { VoiceAudioChunk } from '../src/contracts.js';

const audio: VoiceAudioChunk = { version: '1', sequence: 0, mimeType: 'audio/webm', bytes: new Uint8Array([1, 2, 3]) };
async function* audioStream() { yield audio; }

describe('server HTTP provider adapters', () => {
  it('posts bounded audio and host authorization, then validates the transcript response', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe('POST');
      expect(init?.body).toBeInstanceOf(FormData);
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer host-token');
      return new Response(JSON.stringify({ version: '1', requestId: 'req-1', text: 'hello', locale: 'en-US', confidence: 0.9 }), {
        headers: { 'Content-Type': 'application/json' },
      });
    });
    const provider = new FetchVoiceRecognitionProvider({
      endpoint: 'https://voice.example.test/transcriptions', fetch: fetcher,
      authorizationHeaders: () => ({ Authorization: 'Bearer host-token' }),
    });
    const result = [];
    for await (const event of provider.recognize({
      version: '1', requestId: 'req-1', locale: 'en-US', audio: audioStream(), signal: new AbortController().signal,
    })) result.push(event);
    expect(result).toEqual([{
      version: '1', type: 'transcription.completed', requestId: 'req-1', text: 'hello', locale: 'en-US', confidence: 0.9,
    }]);
  });

  it('preserves streamed audio response bytes and media type', async () => {
    const fetcher = vi.fn(async () => new Response(new ReadableStream<Uint8Array>({
      start(controller) { controller.enqueue(new Uint8Array([10, 11])); controller.enqueue(new Uint8Array([12])); controller.close(); },
    }), { headers: { 'Content-Type': 'audio/mpeg' } }));
    const provider = new FetchVoiceSynthesisProvider({ endpoint: 'https://voice.example.test/speech', fetch: fetcher });
    const result = [];
    for await (const chunk of provider.synthesize({
      version: '1', requestId: 'req-2', text: 'hello', signal: new AbortController().signal,
    })) result.push(chunk);
    expect(result.map((chunk) => [...chunk.bytes])).toEqual([[10, 11], [12]]);
    expect(result.map((chunk) => chunk.sequence)).toEqual([0, 1]);
  });

  it('supports incremental NDJSON recognition events and omits provider response bodies from errors', async () => {
    const ndjson = [
      JSON.stringify({ version: '1', type: 'transcription.partial', requestId: 'req-3', sequence: 0, text: 'hel' }),
      JSON.stringify({ version: '1', type: 'transcription.completed', requestId: 'req-3', text: 'hello' }),
    ].join('\n');
    const provider = new FetchVoiceRecognitionProvider({
      endpoint: 'https://voice.example.test/transcriptions',
      fetch: async () => new Response(ndjson, { headers: { 'Content-Type': 'application/x-ndjson' } }),
    });
    const result = [];
    for await (const event of provider.recognize({
      version: '1', requestId: 'req-3', audio: audioStream(), signal: new AbortController().signal,
    })) result.push(event);
    expect(result.map((event) => event.type)).toEqual(['transcription.partial', 'transcription.completed']);

    const failing = new FetchVoiceSynthesisProvider({
      endpoint: 'https://voice.example.test/speech', fetch: async () => new Response('private upstream detail', { status: 500 }),
    });
    const consume = async (): Promise<void> => {
      for await (const chunk of failing.synthesize({ version: '1', requestId: 'req-4', text: 'x', signal: new AbortController().signal })) {
        if (chunk.bytes.byteLength === 0) throw new Error('empty');
      }
    };
    await expect(consume()).rejects.toThrow(/HTTP 500/u);
    await expect(consume()).rejects.not.toThrow(/private upstream detail/u);
  });

  it('cancels a pending body read when synthesis is aborted', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start() { /* Keep the stream open without producing data. */ },
      cancel() { cancelled = true; },
    });
    const provider = new FetchVoiceSynthesisProvider({
      endpoint: 'https://voice.example.test/speech',
      fetch: async () => new Response(body, { headers: { 'Content-Type': 'audio/mpeg' } }),
    });
    const controller = new AbortController();
    const consume = (async () => {
      for await (const chunk of provider.synthesize({ version: '1', requestId: 'req-pending', text: 'hello', signal: controller.signal })) {
        void chunk;
        throw new Error('Unexpected chunk.');
      }
    })();
    await new Promise((resolve) => setTimeout(resolve, 0));
    controller.abort();
    await expect(consume).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(cancelled).toBe(true);
  });

  it('cancels a pending transcription read when the request is aborted', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start() { /* Keep the stream open without producing data. */ },
      cancel() { cancelled = true; },
    });
    const provider = new FetchVoiceRecognitionProvider({
      endpoint: 'https://voice.example.test/transcriptions',
      fetch: async () => new Response(body, { headers: { 'Content-Type': 'application/x-ndjson' } }),
    });
    const controller = new AbortController();
    const consume = (async () => {
      for await (const event of provider.recognize({
        version: '1', requestId: 'req-pending', locale: 'en-US', audio: audioStream(), signal: controller.signal,
      })) {
        void event;
        throw new Error('Unexpected event.');
      }
    })();
    await new Promise((resolve) => setTimeout(resolve, 0));
    controller.abort();
    await expect(consume).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(cancelled).toBe(true);
  });

  it('rejects embedded credentials and non-HTTP endpoints', () => {
    expect(() => new FetchVoiceSynthesisProvider({ endpoint: 'https://user:pass@voice.example.test/speech' })).toThrow();
    expect(() => new FetchVoiceSynthesisProvider({ endpoint: 'file:///tmp/audio' })).toThrow();
  });
});
