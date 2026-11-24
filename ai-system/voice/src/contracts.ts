import { Type, type Static } from 'typebox';

const requestIdPattern = '^[A-Za-z0-9._:-]{1,128}$';
const localePattern = '^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$';

export const VoiceSynthesisRequestSchema = Type.Object({
  version: Type.Literal('1'),
  requestId: Type.String({ minLength: 1, maxLength: 128, pattern: requestIdPattern }),
  text: Type.String({ minLength: 1, maxLength: 24_000 }),
  locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35, pattern: localePattern })),
  voice: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  pronunciation: Type.Optional(Type.Array(Type.Object({
    text: Type.String({ minLength: 1, maxLength: 200 }),
    sayAs: Type.String({ minLength: 1, maxLength: 300 }),
  }, { additionalProperties: false }), { maxItems: 100 })),
}, { additionalProperties: false });

export const VoiceRecognitionRequestSchema = Type.Object({
  version: Type.Literal('1'),
  requestId: Type.String({ minLength: 1, maxLength: 128, pattern: requestIdPattern }),
  locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35, pattern: localePattern })),
}, { additionalProperties: false });

export const VoiceRecognitionEventSchema = Type.Union([
  Type.Object({
    version: Type.Literal('1'), type: Type.Literal('transcription.partial'),
    requestId: Type.String({ minLength: 1, maxLength: 128 }), sequence: Type.Integer({ minimum: 0 }),
    text: Type.String({ minLength: 1, maxLength: 24_000 }),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'), type: Type.Literal('transcription.completed'),
    requestId: Type.String({ minLength: 1, maxLength: 128 }), text: Type.String({ minLength: 1, maxLength: 24_000 }),
    locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35, pattern: localePattern })),
    confidence: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
  }, { additionalProperties: false }),
]);

export const VoiceTranscriptSchema = Type.Object({
  version: Type.Literal('1'),
  requestId: Type.String({ minLength: 1, maxLength: 128, pattern: requestIdPattern }),
  text: Type.String({ minLength: 1, maxLength: 24_000 }),
  locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35, pattern: localePattern })),
  confidence: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
}, { additionalProperties: false });

export const VoiceActivityEventSchema = Type.Object({
  version: Type.Literal('1'),
  type: Type.Union([Type.Literal('voice.activity.started'), Type.Literal('voice.activity.ended')]),
  atMs: Type.Number({ minimum: 0 }),
  level: Type.Number({ minimum: 0, maximum: 1 }),
}, { additionalProperties: false });

export const VoiceStateSchema = Type.Union([
  Type.Literal('idle'), Type.Literal('capturing'), Type.Literal('recognizing'),
  Type.Literal('synthesizing'), Type.Literal('playing'), Type.Literal('interrupted'),
  Type.Literal('failed'), Type.Literal('closed'),
]);

export const VoiceSessionEventSchema = Type.Union([
  Type.Object({ version: Type.Literal('1'), type: Type.Literal('voice.state'), sessionId: Type.String(), state: VoiceStateSchema }, { additionalProperties: false }),
  VoiceRecognitionEventSchema,
  Type.Object({ version: Type.Literal('1'), type: Type.Literal('voice.error'), sessionId: Type.String(), code: Type.String(), requestId: Type.Optional(Type.String()) }, { additionalProperties: false }),
]);

export type VoiceSynthesisRequest = Static<typeof VoiceSynthesisRequestSchema>;
export type VoiceRecognitionRequest = Static<typeof VoiceRecognitionRequestSchema>;
export type VoiceRecognitionEvent = Static<typeof VoiceRecognitionEventSchema>;
export type VoiceTranscript = Static<typeof VoiceTranscriptSchema>;
export type VoiceActivityEvent = Static<typeof VoiceActivityEventSchema>;
export type VoiceState = Static<typeof VoiceStateSchema>;
export type VoiceSessionEvent = Static<typeof VoiceSessionEventSchema>;

/** Encoded audio; chunks from a synthesis provider must be independently playable or a continuous Media Source byte stream. */
export interface VoiceAudioChunk {
  readonly version: '1';
  readonly sequence: number;
  readonly mimeType: string;
  readonly bytes: Uint8Array;
  readonly durationMs?: number;
}

