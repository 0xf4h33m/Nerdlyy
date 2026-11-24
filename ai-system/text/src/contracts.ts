import { Type, type Static } from 'typebox';

export const TextInputSchema = Type.Object({
  version: Type.Literal('1'),
  requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]{1,128}$' })),
  text: Type.String({ minLength: 1, maxLength: 12_000 }),
  locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35, pattern: '^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$' })),
}, { additionalProperties: false });

export const TextDocumentSchema = Type.Object({
  version: Type.Literal('1'),
  text: Type.String({ minLength: 1, maxLength: 24_000 }),
  format: Type.Union([Type.Literal('plain'), Type.Literal('markdown')]),
  blocks: Type.Optional(Type.Array(Type.Unknown(), { maxItems: 200 })),
  origin: Type.Optional(Type.Object({
    module: Type.String({ minLength: 1, maxLength: 50 }),
    contractVersion: Type.String({ minLength: 1, maxLength: 30 }),
  }, { additionalProperties: false })),
}, { additionalProperties: false });

export const TextStreamEventSchema = Type.Union([
  Type.Object({
    version: Type.Literal('1'),
    type: Type.Literal('text.delta'),
    sequence: Type.Integer({ minimum: 0 }),
    text: Type.String({ minLength: 1, maxLength: 12_000 }),
    requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'),
    type: Type.Literal('text.reset'),
    sequence: Type.Integer({ minimum: 0 }),
    reason: Type.Union([Type.Literal('provider-fallback'), Type.Literal('invalid-output'), Type.Literal('provider-failure'), Type.Literal('turn-failed')]),
    requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'),
    type: Type.Literal('text.completed'),
    totalCharacters: Type.Integer({ minimum: 0, maximum: 24_000 }),
    requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'),
    type: Type.Literal('text.cancelled'),
    code: Type.Literal('REQUEST_CANCELLED'),
    partialCharacters: Type.Integer({ minimum: 0, maximum: 24_000 }),
    requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'),
    type: Type.Literal('text.failed'),
    code: Type.Union([
      Type.Literal('OUTPUT_TOO_LARGE'),
      Type.Literal('INVALID_STREAM_CHUNK'),
      Type.Literal('STREAM_SOURCE_FAILED'),
    ]),
    partialCharacters: Type.Integer({ minimum: 0, maximum: 24_000 }),
    requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  }, { additionalProperties: false }),
]);

export type TextInput = Static<typeof TextInputSchema>;
export type TextDocument = Static<typeof TextDocumentSchema>;
export type TextStreamEvent = Static<typeof TextStreamEventSchema>;
export const TextStreamResetSchema = Type.Object({
  type: Type.Literal('reset'),
  reason: Type.Union([Type.Literal('provider-fallback'), Type.Literal('invalid-output'), Type.Literal('provider-failure'), Type.Literal('turn-failed')]),
}, { additionalProperties: false });
export type TextStreamReset = Static<typeof TextStreamResetSchema>;
export type TextStreamSourceChunk = string | TextStreamReset;

/** JSON-only data accepted for opaque, producer-owned structured content blocks. */
export type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };
