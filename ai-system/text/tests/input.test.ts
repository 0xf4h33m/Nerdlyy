import { describe, expect, it } from 'vitest';
import { normalizeTextInput } from '../src/input.js';
import { TextError } from '../src/errors.js';

describe('normalizeTextInput', () => {
  it('normalizes line endings, Unicode, and surrounding whitespace', () => {
    expect(normalizeTextInput({ version: '1', text: '  Cafe\u0301\r\nplease  ' })).toEqual({
      version: '1', text: 'Café\nplease',
    });
  });

  it('rejects malformed, blank, oversized, unsupported-version, and control-character input', () => {
    for (const value of [
      { version: '2', text: 'hello' },
      { version: '1', text: '   ' },
      { version: '1', text: 'abcdef' },
      { version: '1', text: 'bad\u0000text' },
    ]) {
      expect(() => normalizeTextInput(value, { maxCharacters: 5 })).toThrow(TextError);
    }
  });

  it('accepts tabs and newlines and rejects invalid configured bounds', () => {
    expect(normalizeTextInput({ version: '1', text: 'a\tb\nc' }).text).toBe('a\tb\nc');
    expect(() => normalizeTextInput({ version: '1', text: 'x' }, { maxCharacters: 0 })).toThrow(TypeError);
  });
});
