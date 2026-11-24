import { Type, type Static } from 'typebox';

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });

export const NovaAnimationIntentSchema = Type.Object({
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

export const NovaExpressionSchema = Type.Union([
  Type.Literal('neutral'), Type.Literal('happy'), Type.Literal('confident'), Type.Literal('curious'),
  Type.Literal('thinking'), Type.Literal('confused'), Type.Literal('surprised'), Type.Literal('listening'),
  Type.Literal('speaking'),
]);

const VisemeSchema = Type.Union([
  Type.Literal('rest'), Type.Literal('aa'), Type.Literal('ee'), Type.Literal('ih'), Type.Literal('oh'),
  Type.Literal('oo'), Type.Literal('fv'), Type.Literal('mbp'), Type.Literal('th'), Type.Literal('l'),
]);

export const NovaVisemePoseSchema = Type.Object({
  version: Type.Literal('1'),
  weights: Type.Array(Type.Object({ viseme: VisemeSchema, weight: Type.Number({ minimum: 0, maximum: 1 }) }, { additionalProperties: false }), { maxItems: 3 }),
}, { additionalProperties: false });

export type NovaBehavior = Static<typeof NovaAnimationIntentSchema>['kind'];
export type NovaSpeechStyle = NonNullable<Static<typeof NovaAnimationIntentSchema>['speechStyle']>;
export type NovaPointTarget = NonNullable<Static<typeof NovaAnimationIntentSchema>['target']>;
export type NovaAnimationIntent = Static<typeof NovaAnimationIntentSchema>;
export type NovaExpression = Static<typeof NovaExpressionSchema>;
export type NovaVisemePose = Static<typeof NovaVisemePoseSchema>;

export interface NovaClipPlan {
  readonly semantic: NovaBehavior;
  readonly bodyClip: string;
  readonly faceClip?: string;
  readonly loop: boolean;
  readonly intensity: number;
  readonly eventId: string;
}
