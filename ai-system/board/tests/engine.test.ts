import { describe, expect, it, vi } from 'vitest';
import { BoardError } from '../src/errors.js';

describe('board engine contract surface', () => {
  it('exports browser runtime construction without touching browser globals at module import', async () => {
    const module = await import('../src/board-engine.js');
    expect(module.TeachingBoard).toBeTypeOf('function');
    expect(typeof document).toBe('undefined');
  });

  it('provides stable, typed operation and event errors', () => {
    const error = new BoardError('INVALID_OPERATION', 'step index is invalid');
    expect(error.name).toBe('BoardError');
    expect(error.code).toBe('INVALID_OPERATION');
    expect(vi.fn(() => { throw error; })).toThrow(BoardError);
  });
});
