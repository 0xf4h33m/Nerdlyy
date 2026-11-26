import { describe, expect, it } from 'vitest';
import { BoardError } from '../src/errors.js';
import { validateBoardPresentation } from '../src/validation.js';
import { presentationFromBrainResponse } from '../src/brain-adapter.js';

const presentation = {
  version: '1', id: 'motion-lesson', title: 'Projectile Motion', revealMode: 'incremental',
  steps: [{ id: 'intro', title: 'Two directions', layout: 'split', blocks: [
    { id: 'idea', type: 'paragraph', text: 'Horizontal and vertical motion are independent.' },
    { id: 'equation', type: 'math', expression: 'x = v_0 t', display: true },
  ] }],
} as const;

describe('versioned board contracts', () => {
  it('accepts bounded structured lessons and preserves presentation data', () => {
    expect(validateBoardPresentation(presentation)).toEqual(presentation);
  });

  it('rejects unsupported versions, duplicate block IDs, wrong table widths, and code-bearing objects', () => {
    expect(() => validateBoardPresentation({ ...presentation, version: '2' })).toThrow(BoardError);
    expect(() => validateBoardPresentation({ ...presentation, steps: [{ ...presentation.steps[0], blocks: [
      presentation.steps[0].blocks[0], { ...presentation.steps[0].blocks[0], type: 'paragraph' },
    ] }] })).toThrow(BoardError);
    expect(() => validateBoardPresentation({ ...presentation, steps: [{ ...presentation.steps[0], blocks: [
      { id: 'table', type: 'table', columns: ['A'], rows: [['1', '2']] },
    ] }] })).toThrow(BoardError);
    expect(() => validateBoardPresentation({ ...presentation, steps: [presentation.steps[0], { ...presentation.steps[0] }] })).toThrow(BoardError);
    expect(() => validateBoardPresentation({ ...presentation, onRender: () => undefined })).toThrow(BoardError);
  });

  it('rejects cyclic and accessor-bearing input without invoking getters', () => {
    const cyclic: Record<string, unknown> = { ...presentation };
    cyclic.self = cyclic;
    expect(() => validateBoardPresentation(cyclic)).toThrow(BoardError);
    let invoked = false;
    const accessor = Object.defineProperty({ ...presentation }, 'title', {
      enumerable: true, get: () => { invoked = true; return 'unsafe'; },
    });
    expect(() => validateBoardPresentation(accessor)).toThrow(BoardError);
    expect(invoked).toBe(false);
  });

  it('accepts the maximum block sizes allowed by the Brain v3 response contract', () => {
    const filler = Array.from({ length: 195 }, (_, index) => ({ id: `fill-${index}`, type: 'paragraph', text: 'x' }));
    const wideRows = [Array.from({ length: 20 }, () => 'c'.repeat(4_000))];
    const tallRows = Array.from({ length: 200 }, () => ['x']);
    const board = validateBoardPresentation({
      version: '1', id: 'brain-limits', title: 'Brain limits',
      steps: [{ id: 'limits', blocks: [
        { id: 'long-paragraph', type: 'paragraph', text: 'p'.repeat(24_000) },
        { id: 'long-math', type: 'math', expression: 'm'.repeat(10_000), display: true },
        { id: 'long-code', type: 'code', code: 'c'.repeat(24_000) },
        { id: 'wide-table', type: 'table', columns: Array.from({ length: 20 }, (_, index) => `col-${index}`), rows: wideRows },
        { id: 'tall-table', type: 'table', columns: ['x'], rows: tallRows },
        ...filler,
      ] }],
    });
    expect(board.steps[0]?.blocks).toHaveLength(200);
  });
});

describe('Brain v2 adapter', () => {
  it('maps structured Brain blocks and pads short table rows', () => {
    const board = presentationFromBrainResponse({ version: '2', response: { blocks: [
      { type: 'heading', level: 2, text: 'Result' },
      { type: 'math', expression: 'a^2 + b^2', display: true },
      { type: 'table', columns: ['x', 'y'], rows: [['0', '0'], ['1']] },
      { type: 'code', code: '<script>run()</script>', language: 'text' },
    ] } }, { id: 'brain-turn-1', title: 'Pythagorean theorem' });
    expect(board.steps[0]?.blocks.map((block) => block.type)).toEqual(['heading', 'math', 'table', 'code']);
    const table = board.steps[0]?.blocks[2];
    expect(table?.type === 'table' ? table.rows[1] : undefined).toEqual(['1', '']);
    const code = board.steps[0]?.blocks[3];
    expect(code?.type === 'code' ? code.code : undefined).toContain('<script>');
  });

  it('rejects the wrong Brain response version and unsafe accessors', () => {
    expect(() => presentationFromBrainResponse({ version: '1' }, { id: 'x', title: 'x' })).toThrow(BoardError);
    let invoked = false;
    const unsafe = Object.defineProperty({ version: '2' }, 'response', {
      enumerable: true, get: () => { invoked = true; return { blocks: [] }; },
    });
    expect(() => presentationFromBrainResponse(unsafe, { id: 'x', title: 'x' })).toThrow(BoardError);
    expect(invoked).toBe(false);
  });
});
