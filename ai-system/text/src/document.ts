import { Value } from 'typebox/value';
import { TextDocumentSchema, type JsonValue, type TextDocument } from './contracts.js';
import { TextError } from './errors.js';

const MAX_BLOCK_SERIALIZED_CHARACTERS = 120_000;
const MAX_JSON_NODES = 10_000;
const MAX_JSON_DEPTH = 12;

function cloneJson(value: unknown): JsonValue {
  let nodes = 0;
  let stringCharacters = 0;
  const ancestors = new WeakSet<object>();

  const visit = (current: unknown, depth: number): JsonValue => {
    nodes += 1;
    if (nodes > MAX_JSON_NODES || depth > MAX_JSON_DEPTH) {
      throw new TextError('INVALID_DOCUMENT', 'Structured text data exceeds the nesting or item limit.');
    }
    if (current === null || typeof current === 'boolean') return current;
    if (typeof current === 'string') {
      stringCharacters += current.length;
      if (stringCharacters > MAX_BLOCK_SERIALIZED_CHARACTERS) {
        throw new TextError('INVALID_DOCUMENT', 'Structured text data exceeds the size limit.');
      }
      return current;
    }
    if (typeof current === 'number' && Number.isFinite(current)) return current;
    if (typeof current !== 'object') {
      throw new TextError('INVALID_DOCUMENT', 'Structured text blocks must contain JSON data only.');
    }
    if (ancestors.has(current)) throw new TextError('INVALID_DOCUMENT', 'Structured text blocks cannot contain cycles.');
    ancestors.add(current);
    try {
      if (Array.isArray(current)) {
        if (current.length > MAX_JSON_NODES) throw new TextError('INVALID_DOCUMENT', 'Structured text array is too large.');
        return Array.from(current, (item) => visit(item, depth + 1));
      }
      const prototype = Object.getPrototypeOf(current);
      if (prototype !== Object.prototype && prototype !== null) {
        throw new TextError('INVALID_DOCUMENT', 'Structured text blocks must be plain JSON objects.');
      }
      if (Object.getOwnPropertySymbols(current).length > 0) {
        throw new TextError('INVALID_DOCUMENT', 'Structured text blocks cannot contain symbol keys.');
      }
      const result: Record<string, JsonValue> = Object.create(null) as Record<string, JsonValue>;
      for (const key of Object.keys(current)) {
        stringCharacters += key.length;
        if (key.length > 200 || ['__proto__', 'prototype', 'constructor'].includes(key)
          || stringCharacters > MAX_BLOCK_SERIALIZED_CHARACTERS) {
          throw new TextError('INVALID_DOCUMENT', 'Structured text object contains an invalid or oversized key.');
        }
        const descriptor = Object.getOwnPropertyDescriptor(current, key);
        if (!descriptor || !('value' in descriptor)) {
          throw new TextError('INVALID_DOCUMENT', 'Structured text blocks cannot contain accessor properties.');
        }
        result[key] = visit(descriptor.value, depth + 1);
      }
      return result;
    } finally {
      ancestors.delete(current);
    }
  };

  return visit(value, 0);
}

export function createTextDocument(value: unknown): TextDocument {
  if (!Value.Check(TextDocumentSchema, value)) {
    throw new TextError('INVALID_DOCUMENT', 'Text document does not match contract v1.');
  }
  const candidate = value as TextDocument;
  if (candidate.text.trim().length === 0) throw new TextError('INVALID_DOCUMENT', 'Text documents cannot be blank.');
  const text = candidate.text.replace(/\r\n?/gu, '\n');
  const blocks = candidate.blocks?.map((block) => cloneJson(block));
  return {
    version: '1',
    text,
    format: candidate.format,
    ...(blocks ? { blocks } : {}),
    ...(candidate.origin ? { origin: { ...candidate.origin } } : {}),
  };
}

/** Adapts BrainResponse v2/v3's renderer-independent text envelope without importing Brain. */
export function adaptBrainResponse(value: unknown): TextDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TextError('INVALID_DOCUMENT', 'Brain response must be an object.');
  }
  const response = value as Record<string, unknown>;
  if (response.version !== '2' && response.version !== '3') {
    throw new TextError('UNSUPPORTED_VERSION', 'Text adapter supports BrainResponse versions 2 and 3.');
  }
  if (!response.response || typeof response.response !== 'object' || Array.isArray(response.response)) {
    throw new TextError('INVALID_DOCUMENT', 'Brain response is missing its text envelope.');
  }
  const body = response.response as Record<string, unknown>;
  if (body.format !== 'markdown' || !Array.isArray(body.blocks) || body.blocks.length < 1) {
    throw new TextError('INVALID_DOCUMENT', 'BrainResponse requires Markdown text and structured content blocks.');
  }
  return createTextDocument({
    version: '1',
    text: body.text,
    format: body.format,
    blocks: body.blocks,
    origin: { module: 'brain', contractVersion: String(response.version) },
  });
}

/** @deprecated Use adaptBrainResponse. This alias remains for v2 consumers and accepts v3. */
export const adaptBrainResponseV2 = adaptBrainResponse;

/** Returns canonical text with normalized line endings; it does not render Markdown or HTML. */
export function formatTextDocument(value: unknown, lineEnding: 'lf' | 'crlf' = 'lf'): string {
  if (lineEnding !== 'lf' && lineEnding !== 'crlf') throw new TypeError('Line ending must be "lf" or "crlf".');
  const document = createTextDocument(value);
  return lineEnding === 'crlf' ? document.text.replace(/\n/gu, '\r\n') : document.text;
}

export function serializeTextDocument(value: unknown): string {
  return JSON.stringify(createTextDocument(value));
}
