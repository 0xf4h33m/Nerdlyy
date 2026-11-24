import { describe, expect, it } from 'vitest';
import {
  adaptBrainResponseV2,
  createTextDocument,
  formatTextDocument,
  serializeTextDocument,
} from '../src/document.js';
import { TextError } from '../src/errors.js';

describe('TextDocument', () => {
  it('normalizes line endings and formats without interpreting Markdown', () => {
    const value = { version: '1', text: '# Lesson\r\n**Keep this markup**', format: 'markdown' };
    expect(formatTextDocument(value)).toBe('# Lesson\n**Keep this markup**');
    expect(formatTextDocument(value, 'crlf')).toBe('# Lesson\r\n**Keep this markup**');
    expect(JSON.parse(serializeTextDocument(value)).text).toBe('# Lesson\n**Keep this markup**');
  });

  it('adapts a BrainResponse v2 envelope and retains JSON blocks', () => {
    const document = adaptBrainResponseV2({
      version: '2',
      response: { format: 'markdown', text: 'A lesson', blocks: [{ type: 'equation', value: 'x = 2' }] },
    });
    expect(document).toMatchObject({
      version: '1', text: 'A lesson', format: 'markdown',
      origin: { module: 'brain', contractVersion: '2' },
    });
    expect(document.blocks).toEqual([{ type: 'equation', value: 'x = 2' }]);
  });

  it('rejects unsupported and malformed Brain responses', () => {
    expect(() => adaptBrainResponseV2({ version: '3' })).toThrow(TextError);
    expect(() => adaptBrainResponseV2({ version: '2', response: { format: 'plain', text: 'x', blocks: [] } }))
      .toThrow(TextError);
  });

  it('copies bounded JSON blocks and rejects cycles, class instances, and blank text', () => {
    const block = { label: 'mutable' };
    const doc = createTextDocument({ version: '1', text: 'x', format: 'plain', blocks: [block] });
    block.label = 'changed';
    expect(doc.blocks).toEqual([{ label: 'mutable' }]);
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(() => createTextDocument({ version: '1', text: 'x', format: 'plain', blocks: [cycle] })).toThrow(TextError);
    expect(() => createTextDocument({ version: '1', text: 'x', format: 'plain', blocks: [new Date()] })).toThrow(TextError);
    expect(() => createTextDocument({ version: '1', text: ' ', format: 'plain' })).toThrow(TextError);
  });

  it('rejects sparse arrays and accessor properties instead of silently invoking or dropping data', () => {
    const sparse = new Array(1);
    const accessor = Object.defineProperty({}, 'value', { enumerable: true, get: () => 'side effect' });
    expect(() => createTextDocument({ version: '1', text: 'x', format: 'plain', blocks: [sparse] })).toThrow(TextError);
    expect(() => createTextDocument({ version: '1', text: 'x', format: 'plain', blocks: [accessor] })).toThrow(TextError);
  });
});
