import { describe, expect, it } from 'vitest';
import { JsonTextStreamDecoder } from '../../src/application/json-text-stream.js';

async function decode(chunks: string[]): Promise<{ decoder: JsonTextStreamDecoder; deltas: string[] }> {
  const decoder = new JsonTextStreamDecoder();
  const deltas: string[] = [];
  for (const chunk of chunks) await decoder.push(chunk, (delta) => { deltas.push(delta); });
  return { decoder, deltas };
}

describe('JSON text stream decoder', () => {
  it('rejects a trailing comma after the text field', async () => {
    const { decoder } = await decode(['{"text":"answer",}']);
    expect(decoder.isComplete('answer')).toBe(false);
  });

  it('rejects a duplicate top-level text key instead of concatenating it', async () => {
    const { decoder } = await decode(['{"text":"first","text":"second"}']);
    expect(decoder.isComplete('firstsecond')).toBe(false);
    expect(decoder.text).toBe('first');
  });

  it('holds a split high surrogate until the matching low surrogate arrives', async () => {
    const { decoder, deltas } = await decode(['{"text":"\\uD83D', '\\uDE00"}']);
    expect(deltas).toEqual(['😀']);
    expect(decoder.text).toBe('😀');
    expect(decoder.isComplete('😀')).toBe(true);
  });

  it('flushes an unmatched high surrogate before following ordinary text', async () => {
    const { decoder } = await decode(['{"text":"\\uD83Dx"}']);
    expect(decoder.text).toBe('\uD83Dx');
    expect(decoder.isComplete('\uD83Dx')).toBe(true);
  });
});
