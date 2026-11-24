import { Type, type Static } from 'typebox';

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });
const code = Type.String({ minLength: 1, maxLength: 64, pattern: '^[a-z][a-z0-9._:-]*$' });
const isoDate = Type.String({ minLength: 20, maxLength: 30, format: 'date-time' });

export const AssessmentResultSchema = Type.Object({
  version: Type.Literal('1'), assessmentId: id, subjectId: id, skillId: id,
  outcome: Type.Union([Type.Literal('correct'), Type.Literal('partial'), Type.Literal('incorrect')]),
  difficulty: Type.Union([Type.Literal('easy'), Type.Literal('standard'), Type.Literal('challenging')]),
  hintsUsed: Type.Integer({ minimum: 0, maximum: 20 }),
  misconceptionCodes: Type.Optional(Type.Array(code, { maxItems: 8 })),
  assessedAt: isoDate,
}, { additionalProperties: false });

export const MasteryLevelSchema = Type.Union([
  Type.Literal('unassessed'), Type.Literal('foundational'), Type.Literal('developing'),
  Type.Literal('secure'), Type.Literal('mastered'),
]);

export const MisconceptionCountSchema = Type.Object({ code, count: Type.Integer({ minimum: 1, maximum: 1_000_000 }), lastSeenAt: isoDate }, { additionalProperties: false });

export const MasteryProfileSchema = Type.Object({
  version: Type.Literal('1'), subjectId: id, skillId: id,
  alpha: Type.Number({ minimum: 2, maximum: 1_200_002 }), beta: Type.Number({ minimum: 2, maximum: 1_200_002 }),
  evidenceCount: Type.Integer({ minimum: 0, maximum: 1_000_000 }), weightedEvidence: Type.Number({ minimum: 0, maximum: 1_200_000 }),
  mastery: Type.Number({ minimum: 0, maximum: 1 }), confidence: Type.Number({ minimum: 0, maximum: 1 }),
  level: MasteryLevelSchema, correctStreak: Type.Integer({ minimum: 0, maximum: 1_000_000 }),
  misconceptions: Type.Array(MisconceptionCountSchema, { maxItems: 32 }),
  createdAt: isoDate, updatedAt: isoDate, nextReviewAt: Type.Union([isoDate, Type.Null()]),
}, { additionalProperties: false });

export const LearningPlanSchema = Type.Object({
  version: Type.Literal('1'), generatedAt: isoDate,
  items: Type.Array(Type.Object({
    subjectId: id, skillId: id,
    action: Type.Union([Type.Literal('baseline-assessment'), Type.Literal('targeted-practice'), Type.Literal('spaced-review'), Type.Literal('progressive-practice')]),
    reasonCode: Type.Union([
      Type.Literal('no-assessment-evidence'), Type.Literal('mastery-below-threshold'),
      Type.Literal('review-due'), Type.Literal('review-overdue'), Type.Literal('mastery-secure'),
    ]),
    priority: Type.Integer({ minimum: 0, maximum: 100 }), mastery: Type.Number({ minimum: 0, maximum: 1 }),
    nextReviewAt: Type.Union([isoDate, Type.Null()]),
  }, { additionalProperties: false }), { maxItems: 200 }),
}, { additionalProperties: false });

const BrainObservationSchema = Type.Object({
  observationId: id, kind: Type.Literal('mastery'),
  value: Type.Object({
    level: Type.Union([Type.Literal('beginner'), Type.Literal('developing'), Type.Literal('proficient')]),
    subjectId: id, skillId: id, mastery: Type.Number({ minimum: 0, maximum: 1 }), evidenceCount: Type.Integer({ minimum: 1 }),
  }, { additionalProperties: false }),
  status: Type.Literal('inferred'), source: Type.Literal('learning-engine.v1'),
  confidence: Type.Number({ minimum: 0, maximum: 1 }), createdAt: isoDate, expiresAt: Type.Null(),
}, { additionalProperties: false });

export const BrainObservationBatchSchema = Type.Object({
  version: Type.Literal('1'), observations: Type.Array(BrainObservationSchema, { maxItems: 100 }),
}, { additionalProperties: false });

export type AssessmentResult = Static<typeof AssessmentResultSchema>;
export type MasteryLevel = Static<typeof MasteryLevelSchema>;
export type MisconceptionCount = Static<typeof MisconceptionCountSchema>;
export type MasteryProfile = Static<typeof MasteryProfileSchema>;
export type LearningPlan = Static<typeof LearningPlanSchema>;
export type BrainObservationBatch = Static<typeof BrainObservationBatchSchema>;

export interface LearningRepository {
  /** Atomically deduplicates the assessment, stores the event, and replaces its skill profile. */
  transactAssessment(
    scopeId: string,
    assessment: AssessmentResult,
    reduce: (current: MasteryProfile | undefined) => MasteryProfile,
    signal?: AbortSignal,
  ): Promise<{ readonly duplicate: boolean; readonly profile: MasteryProfile }>;
  listProfiles(scopeId: string, limit: number, signal?: AbortSignal): Promise<readonly MasteryProfile[]>;
  countAssessments(scopeId: string, signal?: AbortSignal): Promise<number>;
}

export interface LearningProgressSnapshot {
  readonly version: '1';
  readonly scopeId: string;
  readonly profiles: readonly MasteryProfile[];
  readonly assessmentCount: number;
}
