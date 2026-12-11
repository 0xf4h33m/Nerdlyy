import { describe, expect, it } from 'vitest';
import { findMathOnlyFenceLineIndexes } from './boardMathFence';

describe('classroom math-only fenced blocks', () => {
  it('recognizes one-line display equations inside a text fence', () => {
    const lines = [
      'component-wise:',
      '```text',
      '$$ \\Sigma F_x = m a_x $$',
      '$$ \\Sigma F_y = m a_y $$',
      '```',
      'next section',
    ];
    expect([...findMathOnlyFenceLineIndexes(lines)]).toEqual([1, 4]);
  });

  it('recognizes equations with opening and closing markers on separate lines', () => {
    const lines = ['```latex', '$$', '\\Sigma F_x = m a_x', '$$', '```'];
    expect([...findMathOnlyFenceLineIndexes(lines)]).toEqual([0, 4]);
  });

  it('recognizes a math fence whose closer is outside the current page', () => {
    expect([...findMathOnlyFenceLineIndexes(['```text', '$$ \\Sigma F_x = m a_x $$'])]).toEqual([0]);
  });

  it('leaves ordinary code and mixed prose/math fenced blocks untouched', () => {
    const code = ['```text', 'const total = 2;', '$$ x = 2 $$', '```'];
    const mixed = ['```', '$$ x = 2 $$', 'This is explanatory text.', '```'];
    const unclosedCode = ['```text', 'const total = 2;'];
    expect([...findMathOnlyFenceLineIndexes(code)]).toEqual([]);
    expect([...findMathOnlyFenceLineIndexes(mixed)]).toEqual([]);
    expect([...findMathOnlyFenceLineIndexes(unclosedCode)]).toEqual([]);
  });

  it('ignores empty fenced blocks', () => {
    expect([...findMathOnlyFenceLineIndexes(['```', '```'])]).toEqual([]);
  });
});
