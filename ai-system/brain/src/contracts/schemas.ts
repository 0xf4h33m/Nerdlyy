import { LessonVisualSchema, VisualPresentationSchema } from './visual-contract.js';
import { Type, type Static } from 'typebox';

export const IntentKindSchema = Type.Union([
  Type.Literal('explanation'),
  Type.Literal('step-by-step'),
  Type.Literal('simplification'),
  Type.Literal('example'),
  Type.Literal('problem-solving'),
  Type.Literal('question'),
  Type.Literal('quiz'),
  Type.Literal('revision'),
  Type.Literal('misconception-correction'),
  Type.Literal('continuation'),
  Type.Literal('visual-request'),
  Type.Literal('redirection'),
  Type.Literal('interruption'),
  Type.Literal('general'),
]);

export const StrategySchema = Type.Union([
  Type.Literal('direct-explanation'),
  Type.Literal('socratic'),
  Type.Literal('guided-discovery'),
  Type.Literal('conceptual-breakdown'),
  Type.Literal('visual-explanation'),
  Type.Literal('mathematical-derivation'),
  Type.Literal('worked-example'),
  Type.Literal('guided-exercise'),
  Type.Literal('real-world-analogy'),
  Type.Literal('revision'),
  Type.Literal('assessment'),
  Type.Literal('misconception-correction'),
]);

export const ContentPartSchema = Type.Union([
  Type.Object({
    type: Type.Literal('text'),
    text: Type.String({ minLength: 1, maxLength: 12_000 }),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('reference'),
    referenceId: Type.String({ minLength: 1, maxLength: 200, pattern: '^[A-Za-z0-9._:/-]+$' }),
    mediaType: Type.Union([
      Type.Literal('audio'), Type.Literal('image'), Type.Literal('document'), Type.Literal('other'),
    ]),
  }, { additionalProperties: false }),
]);

export const TeachingTurnRequestSchema = Type.Object({
  version: Type.Optional(Type.Literal('1')),
  requestId: Type.Optional(Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]{1,128}$' })),
  turnId: Type.Optional(Type.String({ minLength: 8, maxLength: 128, pattern: '^[A-Za-z0-9._:-]{8,128}$' })),
  sessionId: Type.String({ minLength: 8, maxLength: 128, pattern: '^[A-Za-z0-9._:-]{8,128}$' }),
  message: Type.String({ minLength: 1, maxLength: 12_000 }),
  content: Type.Optional(Type.Array(ContentPartSchema, { minItems: 1, maxItems: 16 })),
  locale: Type.Optional(Type.String({ minLength: 2, maxLength: 35 })),
  preferences: Type.Optional(Type.Object({
    strategy: Type.Optional(StrategySchema),
    responseStyle: Type.Optional(Type.String({ maxLength: 80 })),
    language: Type.Optional(Type.String({ minLength: 2, maxLength: 35 })),
    tone: Type.Optional(Type.Union([Type.Literal('casual'), Type.Literal('balanced'), Type.Literal('formal')])),
    responseLength: Type.Optional(Type.Union([Type.Literal('short'), Type.Literal('balanced'), Type.Literal('detailed')])),
    explanationDepth: Type.Optional(Type.Union([Type.Literal('simple'), Type.Literal('balanced'), Type.Literal('advanced')])),
    technicalTerminology: Type.Optional(Type.Union([Type.Literal('avoid'), Type.Literal('balanced'), Type.Literal('technical')])),
    examples: Type.Optional(Type.Union([Type.Literal('frequent'), Type.Literal('when-useful'), Type.Literal('minimal')])),
    formatting: Type.Optional(Type.Union([Type.Literal('structured'), Type.Literal('prose'), Type.Literal('bullets')])),
    stepByStep: Type.Optional(Type.Boolean()),
  }, { additionalProperties: false })),
  deadlineAt: Type.Optional(Type.String({ minLength: 20, maxLength: 40 })),
}, { additionalProperties: false });

export const CreateSessionRequestSchema = Type.Object({
  sessionId: Type.Optional(Type.String({ minLength: 8, maxLength: 128, pattern: '^[A-Za-z0-9._:-]{8,128}$' })),
}, { additionalProperties: false });

export const CapabilityRequestSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 80 }),
  version: Type.Integer({ minimum: 1, maximum: 100 }),
  payload: Type.Record(Type.String(), Type.Union([
    Type.String({ maxLength: 2_000 }),
    Type.Number(),
    Type.Boolean(),
    Type.Array(Type.Union([Type.String({ maxLength: 500 }), Type.Number(), Type.Boolean()]), { maxItems: 100 }),
  ])),
});

export const ResponseBlockSchema = Type.Union([
  Type.Object({
    type: Type.Literal('heading'),
    level: Type.Integer({ minimum: 1, maximum: 6 }),
    text: Type.String({ minLength: 1, maxLength: 4_000 }),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('paragraph'),
    text: Type.String({ minLength: 1, maxLength: 24_000 }),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('math'),
    expression: Type.String({ minLength: 1, maxLength: 10_000 }),
    display: Type.Boolean(),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('list'),
    ordered: Type.Boolean(),
    items: Type.Array(Type.String({ minLength: 1, maxLength: 4_000 }), { minItems: 1, maxItems: 100 }),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('table'),
    columns: Type.Array(Type.String({ minLength: 1, maxLength: 1_000 }), { minItems: 1, maxItems: 20 }),
    rows: Type.Array(Type.Array(Type.String({ maxLength: 4_000 }), { maxItems: 20 }), { maxItems: 200 }),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('code'),
    code: Type.String({ minLength: 1, maxLength: 24_000 }),
    language: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
  }, { additionalProperties: false }),
  Type.Object({
    type: Type.Literal('question'),
    text: Type.String({ minLength: 1, maxLength: 4_000 }),
  }, { additionalProperties: false }),
]);

export const BehaviourIntentSchema = Type.Object({
  kind: Type.Union([
    Type.Literal('explain'), Type.Literal('emphasize'), Type.Literal('think'),
    Type.Literal('listen'), Type.Literal('ask'), Type.Literal('celebrate'), Type.Literal('idle'),
  ]),
  intensity: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
});

export const IntentAnalysisSchema = Type.Object({
  intent: IntentKindSchema,
  objective: Type.String({ minLength: 1, maxLength: 300, pattern: '\\S' }),
  complexity: Type.Union([Type.Literal('simple'), Type.Literal('moderate'), Type.Literal('complex')]),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
  ambiguous: Type.Boolean(),
  needsClarification: Type.Boolean(),
  clarificationQuestion: Type.Optional(Type.String({ minLength: 1, maxLength: 400, pattern: '\\S' })),
  learnerLevel: Type.Union([
    Type.Literal('unknown'), Type.Literal('beginner'), Type.Literal('developing'), Type.Literal('proficient'),
  ]),
  candidateStrategies: Type.Array(StrategySchema, { maxItems: 3 }),
}, { additionalProperties: false });

export const DecisionTraceSchema = Type.Object({
  selectedAction: Type.Union([
    Type.Literal('answer'), Type.Literal('clarify'), Type.Literal('finish'), Type.Literal('safe-fallback'),
  ]),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
  reasoningDepth: Type.Union([Type.Literal('fast'), Type.Literal('balanced'), Type.Literal('deep')]),
  reasonCodes: Type.Array(Type.String({ minLength: 1, maxLength: 100 }), { maxItems: 12 }),
  factors: Type.Array(Type.Object({
    factor: Type.String({ minLength: 1, maxLength: 80 }),
    outcome: Type.Union([Type.Literal('supports'), Type.Literal('limits'), Type.Literal('vetoes'), Type.Literal('neutral')]),
  }, { additionalProperties: false }), { maxItems: 12 }),
  stages: Type.Array(Type.Union([
    Type.Literal('intent-rules'), Type.Literal('intent-analysis'), Type.Literal('context-selection'),
    Type.Literal('strategy-selection'), Type.Literal('policy-decision'), Type.Literal('response-generation'),
    Type.Literal('provider-fallback'), Type.Literal('safe-fallback'),
  ]), { maxItems: 8 }),
}, { additionalProperties: false });

export const ModelUsageSummarySchema = Type.Object({
  inputTokens: Type.Integer({ minimum: 0 }),
  outputTokens: Type.Integer({ minimum: 0 }),
  estimatedCostUsd: Type.Number({ minimum: 0 }),
}, { additionalProperties: false });

export const BrainResponseSchema = Type.Object({
  version: Type.Literal('3'),
  requestId: Type.String({ minLength: 1, maxLength: 128 }),
  turnId: Type.String({ minLength: 1, maxLength: 128 }),
  sessionId: Type.String({ minLength: 8, maxLength: 128 }),
  response: Type.Object({
    text: Type.String({ minLength: 1, maxLength: 24_000 }),
    format: Type.Literal('markdown'),
    blocks: Type.Array(ResponseBlockSchema, { minItems: 1, maxItems: 200 }),
    presentation: VisualPresentationSchema,
  }, { additionalProperties: false }),
  teaching: Type.Object({
    intent: IntentKindSchema,
    strategy: StrategySchema,
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
  }, { additionalProperties: false }),
  capabilities: Type.Array(CapabilityRequestSchema, { maxItems: 8 }),
  behaviours: Type.Array(BehaviourIntentSchema, { maxItems: 8 }),
  contextUpdate: Type.Object({ summary: Type.Union([Type.String({ maxLength: 2_000 }), Type.Null()]) }, { additionalProperties: false }),
  usage: Type.Optional(ModelUsageSummarySchema),
  decisionTrace: DecisionTraceSchema,
  nextAction: Type.Union([Type.Literal('continue'), Type.Literal('clarify'), Type.Literal('finish')]),
  completion: Type.Object({ state: Type.Union([Type.Literal('complete'), Type.Literal('interrupted')]) }, { additionalProperties: false }),
}, { additionalProperties: false });

export const StoredTurnSchema = Type.Object({
  turnId: Type.String({ minLength: 8, maxLength: 128 }),
  sessionId: Type.String({ minLength: 8, maxLength: 128 }),
  requestId: Type.String({ minLength: 1, maxLength: 128 }),
  response: BrainResponseSchema,
  createdAt: Type.String({ minLength: 1, maxLength: 40 }),
}, { additionalProperties: false });

const MemoryCandidateFields = {
  value: Type.String({ minLength: 4, maxLength: 1_000, pattern: '\\S' }),
  evidence: Type.String({ minLength: 8, maxLength: 500, pattern: '\\S' }),
  confidence: Type.Number({ minimum: 0.85, maximum: 1 }),
};

// Keep inferred evidence separate from verified mastery and learner-profile controls.
export const MemoryCandidateSchema = Type.Union([
  Type.Object({
    ...MemoryCandidateFields,
    category: Type.Literal('knowledge'),
    kind: Type.Union([Type.Literal('demonstrated-skill'), Type.Literal('misconception'), Type.Literal('knowledge-gap')]),
  }, { additionalProperties: false }),
  Type.Object({
    ...MemoryCandidateFields,
    category: Type.Literal('project_goal'),
    kind: Type.Union([Type.Literal('project-decision'), Type.Literal('project-constraint'), Type.Literal('project-milestone'), Type.Literal('project-pending-task')]),
  }, { additionalProperties: false }),
]);

export const ModelAnswerSchema = Type.Object({
  text: Type.String({ minLength: 1, maxLength: 24_000, pattern: '\\S' }),
  contextUpdate: Type.Optional(Type.Object({
    summary: Type.Optional(Type.Union([Type.String({ maxLength: 2_000 }), Type.Null()])),
    memoryCandidates: Type.Optional(Type.Array(MemoryCandidateSchema, { maxItems: 4 })),
  }, { additionalProperties: false })),
  visuals: Type.Array(LessonVisualSchema, { maxItems: 4 }),
}, { additionalProperties: false });

export type IntentKind = Static<typeof IntentKindSchema>;
export type TeachingStrategyId = Static<typeof StrategySchema>;
export type ContentPart = Static<typeof ContentPartSchema>;
export type TeachingTurnRequest = Static<typeof TeachingTurnRequestSchema>;
export type CreateSessionRequest = Static<typeof CreateSessionRequestSchema>;
export type CapabilityRequest = Static<typeof CapabilityRequestSchema>;
export type ResponseBlock = Static<typeof ResponseBlockSchema>;
export type BehaviourIntent = Static<typeof BehaviourIntentSchema>;
export type IntentAnalysis = Static<typeof IntentAnalysisSchema>;
export type DecisionTrace = Static<typeof DecisionTraceSchema>;
export type BrainResponse = Static<typeof BrainResponseSchema>;
export type StoredTurnContract = Static<typeof StoredTurnSchema>;
export type ModelAnswer = Static<typeof ModelAnswerSchema>;
export type MemoryCandidate = Static<typeof MemoryCandidateSchema>;
export type ModelUsageSummary = Static<typeof ModelUsageSummarySchema>;
