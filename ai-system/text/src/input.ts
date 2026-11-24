import { Value } from 'typebox/value';
import { TextInputSchema, type TextInput } from './contracts.js';
import { TextError } from './errors.js';

export interface NormalizeTextInputOptions {
  readonly maxCharacters?: number;
}

export function normalizeTextInput(value: unknown, options: NormalizeTextInputOptions = {}): TextInput {
  const maxCharacters = options.maxCharacters ?? 12_000;
  if (!Number.isSafeInteger(maxCharacters) || maxCharacters < 1 || maxCharacters > 12_000) {
    throw new TypeError('Text input limit must be an integer between 1 and 12000.');
  }
  if (!Value.Check(TextInputSchema, value)) {
    throw new TextError('INVALID_INPUT', 'Text input does not match contract v1.');
  }
  const input = value as TextInput;
  const text = input.text.replace(/\r\n?/gu, '\n').normalize('NFC').trim();
  const hasUnsupportedControl = [...text].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return (codePoint >= 0 && codePoint <= 8)
      || codePoint === 11 || codePoint === 12 || (codePoint >= 14 && codePoint <= 31) || codePoint === 127;
  });
  if (!text || text.length > maxCharacters || hasUnsupportedControl) {
    throw new TextError('INVALID_INPUT', 'Text is empty, contains unsupported control characters, or exceeds the configured limit.');
  }
  return {
    version: '1',
    text,
    ...(input.requestId ? { requestId: input.requestId } : {}),
    ...(input.locale ? { locale: input.locale } : {}),
  };
}
