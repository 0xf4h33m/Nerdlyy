import { describe, expect, it } from 'vitest';
import { streamTextChunks } from '../src/streaming.js';
import type { TextStreamSourceChunk } from '../src/contracts.js';

async function collect(source: AsyncIterable<TextStreamSourceChunk>, options?: Parameters<typeof streamTextChunks>[1]) {
  const events = [];
  for await (const item of streamTextChunks(source, options)) events.push(item);
  return events;
}

describe('streamTextChunks', () => {
  it('emits bounded ordered deltas and one completion event', async () => {
    async function* source() { yield 'A🙂BC'; yield 'D'; }
    const events = await collect(source(), { maxChunkCharacters: 2 });
    expect(events.map((item) => item.type)).toEqual(['text.delta', 'text.delta', 'text.delta', 'text.completed']);
    expect(events.slice(0, 3).map((item) => item.type === 'text.delta' ? [item.sequence, item.text] : null))
      .toEqual([[0, 'A🙂'], [1, 'BC'], [2, 'D']]);
    expect(events.at(-1)).toMatchObject({ totalCharacters: 5 });
  });

  it('does not emit completion for oversized output and reports delivered partial text', async () => {
    async function* source() { yield 'ok'; yield 'too much'; }
    const events = await collect(source(), { maxCharacters: 5 });
    expect(events.at(-1)).toMatchObject({ type: 'text.failed', code: 'OUTPUT_TOO_LARGE', partialCharacters: 2 });
    expect(events.some((item) => item.type === 'text.completed')).toBe(false);
  });

  it('clears provisional text on a provider reset and preserves ordered sequence numbers', async () => {
    async function* source() {
      yield 'discard this attempt';
      yield { type: 'reset', reason: 'provider-fallback' } as const;
      yield 'keep this answer';
    }
    const events = await collect(source());
    expect(events.map((item) => item.type)).toEqual(['text.delta', 'text.reset', 'text.delta', 'text.completed']);
    expect(events.filter((item) => 'sequence' in item).map((item) => item.sequence)).toEqual([0, 1, 2]);
    expect(events[1]).toMatchObject({ reason: 'provider-fallback' });
    expect(events.at(-1)).toMatchObject({ totalCharacters: 16 });
  });

  it('reports source failure without losing the terminal outcome', async () => {
    async function* source(): AsyncGenerator<string> { yield 'partial'; throw new Error('provider detail'); }
    const events = await collect(source());
    expect(events.at(-1)).toMatchObject({ type: 'text.failed', code: 'STREAM_SOURCE_FAILED', partialCharacters: 7 });
  });

  it('cancels while awaiting the next chunk and reports the completed prefix', async () => {
    const controller = new AbortController();
    async function* source(): AsyncGenerator<string> {
      yield 'prefix';
      await new Promise<void>((resolve) => controller.signal.addEventListener('abort', () => resolve(), { once: true }));
      yield 'unreachable';
    }
    const eventsPromise = collect(source(), { signal: controller.signal });
    await new Promise((resolve) => setTimeout(resolve, 0));
    controller.abort();
    const events = await eventsPromise;
    expect(events.at(-1)).toMatchObject({ type: 'text.cancelled', partialCharacters: 6 });
  });

  it('reports iterator initialization errors as a terminal stream failure', async () => {
    const source = {
      [Symbol.asyncIterator](): AsyncIterator<string> { throw new Error('untrusted iterator'); },
    };
    const events = await collect(source);
    expect(events).toEqual([expect.objectContaining({
      type: 'text.failed', code: 'STREAM_SOURCE_FAILED', partialCharacters: 0,
    })]);
  });

  it('returns cancellation immediately when already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const events = await collect({ [Symbol.asyncIterator]: () => { throw new Error('must not start'); } }, {
      signal: controller.signal,
    });
    expect(events).toEqual([expect.objectContaining({ type: 'text.cancelled', partialCharacters: 0 })]);
  });
});
