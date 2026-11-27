import { Type, type Static } from 'typebox';

export const SessionCapabilitySchema = Type.Union([
  Type.Literal('text'), Type.Literal('voice'), Type.Literal('visual'),
  Type.Literal('board'), Type.Literal('teacher'), Type.Literal('room'),
]);

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });
const capability = SessionCapabilitySchema;
const jsonEvent = Type.Object({
  type: Type.String({ minLength: 1, maxLength: 80, pattern: '^[a-z][a-z0-9.-]*$' }),
  payload: Type.Unknown(),
}, { additionalProperties: false });

export const SessionActionSchema = Type.Object({
  version: Type.Literal('1'), id, capability,
  command: Type.String({ minLength: 1, maxLength: 80, pattern: '^[a-z][a-z0-9.-]*$' }),
  payload: Type.Unknown(),
  failurePolicy: Type.Union([Type.Literal('continue'), Type.Literal('stop-turn')]),
}, { additionalProperties: false });

export const SessionTurnPlanSchema = Type.Object({
  version: Type.Literal('1'), turnId: id, requestId: id,
  actions: Type.Array(SessionActionSchema, { minItems: 1, maxItems: 64 }),
}, { additionalProperties: false });

const envelope = {
  version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }),
  sessionId: id, timeMs: Type.Number({ minimum: 0 }),
};
const turnEnvelope = { ...envelope, turnId: id };

export const SessionEventSchema = Type.Union([
  Type.Object({ ...turnEnvelope, type: Type.Literal('turn.queued'), requestId: id, actionCount: Type.Integer({ minimum: 1, maximum: 64 }) }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('turn.started'), requestId: id }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('action.started'), actionId: id, capability, command: Type.String({ minLength: 1, maxLength: 80 }) }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('participant.event'), actionId: id, capability, event: jsonEvent }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('action.completed'), actionId: id, result: Type.Optional(Type.Unknown()) }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('action.failed'), actionId: id, code: Type.Union([
    Type.Literal('CAPABILITY_UNAVAILABLE'), Type.Literal('PARTICIPANT_FAILED'),
    Type.Literal('TIMEOUT'), Type.Literal('INVALID_RESULT'),
  ]) }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('action.skipped'), actionId: id, code: Type.Literal('EARLIER_ACTION_FAILED') }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('turn.completed'), status: Type.Union([Type.Literal('completed'), Type.Literal('partial')]) }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('turn.failed'), actionId: id, code: Type.Literal('STOPPED_AFTER_ACTION_FAILURE') }, { additionalProperties: false }),
  Type.Object({ ...turnEnvelope, type: Type.Literal('turn.interrupted'), reason: Type.String({ minLength: 1, maxLength: 80 }) }, { additionalProperties: false }),
  Type.Object({ ...envelope, type: Type.Literal('session.closed') }, { additionalProperties: false }),
]);

export type SessionCapability = Static<typeof SessionCapabilitySchema>;
export type SessionAction = Static<typeof SessionActionSchema>;
export type SessionTurnPlan = Static<typeof SessionTurnPlanSchema>;
export type SessionEvent = Static<typeof SessionEventSchema>;
export type JsonData = null | boolean | number | string | readonly JsonData[] | { readonly [key: string]: JsonData };

export interface SessionActionContext {
  readonly sessionId: string;
  readonly turnId: string;
  readonly requestId: string;
  readonly actionId: string;
  readonly signal: AbortSignal;
  /** Emit validated data events. Returns false when this action is stale or cancelled. */
  emit(event: { readonly type: string; readonly payload: JsonData }): boolean;
}

export interface SessionParticipant {
  execute(action: SessionAction, context: SessionActionContext): Promise<JsonData | void> | JsonData | void;
  cancel?(context: SessionActionContext, reason: string): Promise<void> | void;
}

export type SessionParticipants = Partial<Readonly<Record<SessionCapability, SessionParticipant>>>;

export type ActionOutcome =
  | { readonly actionId: string; readonly status: 'completed'; readonly result?: JsonData }
  | { readonly actionId: string; readonly status: 'failed'; readonly code: string }
  | { readonly actionId: string; readonly status: 'skipped'; readonly code: 'EARLIER_ACTION_FAILED' };

export interface SessionTurnResult {
  readonly version: '1';
  readonly turnId: string;
  readonly status: 'completed' | 'partial' | 'failed' | 'interrupted';
  readonly actions: readonly ActionOutcome[];
}

export interface SessionSnapshot {
  readonly version: '1';
  readonly sessionId: string;
  readonly lastSequence: number;
  readonly closed: boolean;
  readonly activeTurnId?: string;
  readonly turns: readonly { readonly turnId: string; readonly status: 'queued' | 'active' | SessionTurnResult['status']; readonly actions: readonly string[] }[];
}
