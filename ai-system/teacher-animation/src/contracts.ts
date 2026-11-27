import { Type, type Static } from 'typebox';

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });

export const TeacherAnimationIntentSchema = Type.Object({
  version: Type.Literal('1'), eventId: id,
  kind: Type.Union([
    Type.Literal('idle'), Type.Literal('listen'), Type.Literal('think'), Type.Literal('speak'),
    Type.Literal('explain'), Type.Literal('emphasize'), Type.Literal('ask'), Type.Literal('celebrate'),
    Type.Literal('greet'), Type.Literal('point'), Type.Literal('demonstrate'), Type.Literal('summarize'),
  ]),
  intensity: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
  target: Type.Optional(Type.Union([
    Type.Literal('upper-left'), Type.Literal('upper-center'), Type.Literal('upper-right'),
    Type.Literal('middle-left'), Type.Literal('middle-right'),
    Type.Literal('lower-left'), Type.Literal('lower-center'), Type.Literal('lower-right'),
  ])),
  speechStyle: Type.Optional(Type.Union([
    Type.Literal('concept'), Type.Literal('contrast'), Type.Literal('definition'), Type.Literal('example'),
    Type.Literal('instruction'), Type.Literal('quick-emphasis'), Type.Literal('recap'),
    Type.Literal('slow-emphasis'), Type.Literal('story'), Type.Literal('transition'),
  ])),
}, { additionalProperties: false });

export const TeacherExpressionSchema = Type.Union([
  Type.Literal('neutral'), Type.Literal('happy'), Type.Literal('confident'), Type.Literal('curious'),
  Type.Literal('thinking'), Type.Literal('confused'), Type.Literal('surprised'), Type.Literal('listening'),
  Type.Literal('speaking'),
]);

const VisemeSchema = Type.Union([
  Type.Literal('rest'), Type.Literal('aa'), Type.Literal('ee'), Type.Literal('ih'), Type.Literal('oh'),
  Type.Literal('oo'), Type.Literal('fv'), Type.Literal('mbp'), Type.Literal('th'), Type.Literal('l'),
]);

export const TeacherVisemePoseSchema = Type.Object({
  version: Type.Literal('1'),
  weights: Type.Array(Type.Object({ viseme: VisemeSchema, weight: Type.Number({ minimum: 0, maximum: 1 }) }, { additionalProperties: false }), { maxItems: 3 }),
}, { additionalProperties: false });

export type TeacherBehavior = Static<typeof TeacherAnimationIntentSchema>['kind'];
export type TeacherSpeechStyle = NonNullable<Static<typeof TeacherAnimationIntentSchema>['speechStyle']>;
export type TeacherPointTarget = NonNullable<Static<typeof TeacherAnimationIntentSchema>['target']>;
export type TeacherAnimationIntent = Static<typeof TeacherAnimationIntentSchema>;
export type TeacherExpression = Static<typeof TeacherExpressionSchema>;
export type TeacherVisemePose = Static<typeof TeacherVisemePoseSchema>;

export interface TeacherClipPlan {
  readonly semantic: TeacherBehavior;
  readonly bodyClip: string;
  readonly faceClip?: string;
  readonly loop: boolean;
  readonly intensity: number;
  readonly eventId: string;
}
