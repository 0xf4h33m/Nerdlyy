import { Value } from 'typebox/value';
import {
  AssessmentResultSchema, BrainObservationBatchSchema, LearningPlanSchema, MasteryProfileSchema,
  type AssessmentResult, type BrainObservationBatch, type LearningPlan, type LearningProgressSnapshot,
  type LearningRepository, type MasteryLevel, type MasteryProfile,
} from './contracts.js';
import { LearningError } from './errors.js';

const DAY_MS = 86_400_000;
const MAX_PROFILES = 200;

export interface LearningEngineOptions { readonly repository: LearningRepository }

export class LearningEngine {
  readonly #repository: LearningRepository;

  constructor(options: LearningEngineOptions) { this.#repository = options.repository; }

  async recordAssessment(scopeId: string, assessmentValue: unknown, signal?: AbortSignal): Promise<{ readonly duplicate: boolean; readonly profile: MasteryProfile }> {
    assertScope(scopeId);
    throwIfAborted(signal);
    const assessment = validateAssessment(assessmentValue);
    try {
      const outcome = await this.#repository.transactAssessment(scopeId, assessment, (current) => reduceMastery(current, assessment), signal);
      if (!Value.Check(MasteryProfileSchema, outcome.profile)) throw new LearningError('INVALID_REPOSITORY_DATA', 'Learning repository returned an invalid mastery profile.');
      return Object.freeze({ duplicate: outcome.duplicate, profile: freezeProfile(outcome.profile) });
    } catch (error) {
      if (error instanceof LearningError) throw error;
      if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Learning update was cancelled.', { cause: error });
      throw new LearningError('REPOSITORY_UNAVAILABLE', 'Assessment progress could not be committed.', { cause: error });
    }
  }

  async getProgress(scopeId: string, signal?: AbortSignal): Promise<LearningProgressSnapshot> {
    assertScope(scopeId);
    throwIfAborted(signal);
    try {
      const [profiles, assessmentCount] = await Promise.all([
        this.#repository.listProfiles(scopeId, MAX_PROFILES, signal),
        this.#repository.countAssessments(scopeId, signal),
      ]);
      if (profiles.some((item) => !Value.Check(MasteryProfileSchema, item))) throw new LearningError('INVALID_REPOSITORY_DATA', 'Learning repository returned an invalid profile.');
      if (!Number.isSafeInteger(assessmentCount) || assessmentCount < 0) throw new LearningError('INVALID_REPOSITORY_DATA', 'Learning repository returned an invalid assessment count.');
      return Object.freeze({ version: '1', scopeId, profiles: Object.freeze(profiles.map(freezeProfile)), assessmentCount });
    } catch (error) {
      if (error instanceof LearningError) throw error;
      if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Learning progress query was cancelled.', { cause: error });
      throw new LearningError('REPOSITORY_UNAVAILABLE', 'Learning progress could not be loaded.', { cause: error });
    }
  }

  async buildPlan(scopeId: string, options: { readonly now?: string; readonly limit?: number; readonly skills?: readonly { readonly subjectId: string; readonly skillId: string }[] } = {}, signal?: AbortSignal): Promise<LearningPlan> {
    const progress = await this.getProgress(scopeId, signal);
    const now = options.now ?? new Date().toISOString();
    if (!Number.isFinite(Date.parse(now))) throw new LearningError('INVALID_ASSESSMENT', 'Learning-plan reference time is invalid.');
    const limit = options.limit ?? 50;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw new LearningError('INVALID_ASSESSMENT', 'Learning-plan limit must be between 1 and 200.');
    const reference = Date.parse(now);
    const profiles = new Map(progress.profiles.map((profile) => [`${profile.subjectId}\u001f${profile.skillId}`, profile]));
    const requestedSkills = options.skills ?? [];
    if (requestedSkills.length > MAX_PROFILES) throw new LearningError('INVALID_ASSESSMENT', 'Learning-plan skill list exceeds 200 entries.');
    const requestedKeys = new Set<string>();
    for (const skill of requestedSkills) {
      if (!/^[A-Za-z0-9._:-]{1,128}$/.test(skill.subjectId) || !/^[A-Za-z0-9._:-]{1,128}$/.test(skill.skillId)) {
        throw new LearningError('INVALID_ASSESSMENT', 'Learning-plan skill IDs are invalid.');
      }
      const key = `${skill.subjectId}\u001f${skill.skillId}`;
      if (requestedKeys.has(key)) throw new LearningError('INVALID_ASSESSMENT', 'Learning-plan skills must be unique.');
      requestedKeys.add(key);
      if (!profiles.has(key)) profiles.set(key, {
        version: '1', subjectId: skill.subjectId, skillId: skill.skillId,
        alpha: 2, beta: 2, evidenceCount: 0, weightedEvidence: 0, mastery: 0.5,
        confidence: 0, level: 'unassessed', correctStreak: 0, misconceptions: [],
        createdAt: now, updatedAt: now, nextReviewAt: null,
      });
    }
    const items = [...profiles.values()].map((profile) => {
      if (profile.evidenceCount === 0) return { subjectId: profile.subjectId, skillId: profile.skillId, action: 'baseline-assessment' as const, reasonCode: 'no-assessment-evidence' as const, priority: 70, mastery: profile.mastery, nextReviewAt: null };
      // An unparseable nextReviewAt used to produce NaN, and every NaN
      // comparison is false — the skill silently never got scheduled for
      // review again. Treat malformed dates as overdue instead.
      const parsedDueAt = profile.nextReviewAt === null ? Number.POSITIVE_INFINITY : Date.parse(profile.nextReviewAt);
      const dueAt = Number.isFinite(parsedDueAt) ? parsedDueAt : Number.NEGATIVE_INFINITY;
      if (dueAt <= reference) return {
        subjectId: profile.subjectId, skillId: profile.skillId, action: 'spaced-review' as const,
        reasonCode: dueAt < reference ? 'review-overdue' as const : 'review-due' as const,
        priority: dueAt < reference ? 95 : 85, mastery: profile.mastery, nextReviewAt: profile.nextReviewAt,
      };
      if (profile.mastery < 0.65) return { subjectId: profile.subjectId, skillId: profile.skillId, action: 'targeted-practice' as const, reasonCode: 'mastery-below-threshold' as const, priority: 80, mastery: profile.mastery, nextReviewAt: profile.nextReviewAt };
      return { subjectId: profile.subjectId, skillId: profile.skillId, action: 'progressive-practice' as const, reasonCode: 'mastery-secure' as const, priority: 40, mastery: profile.mastery, nextReviewAt: profile.nextReviewAt };
    }).toSorted((left, right) => right.priority - left.priority || left.mastery - right.mastery || left.skillId.localeCompare(right.skillId)).slice(0, limit);
    const plan = { version: '1' as const, generatedAt: new Date(reference).toISOString(), items };
    if (!Value.Check(LearningPlanSchema, plan)) throw new LearningError('INVALID_REPOSITORY_DATA', 'Learning engine produced an invalid plan.');
    return plan;
  }

  async toBrainObservations(scopeId: string, signal?: AbortSignal): Promise<BrainObservationBatch> {
    const progress = await this.getProgress(scopeId, signal);
    const observations = progress.profiles.filter((profile) => profile.evidenceCount > 0).slice(0, 100).map((profile) => ({
      observationId: `learning-mastery-${stableId(`${scopeId}\n${profile.subjectId}\n${profile.skillId}`)}`,
      kind: 'mastery' as const,
      value: {
        level: brainLevel(profile.level), subjectId: profile.subjectId, skillId: profile.skillId,
        mastery: profile.mastery, evidenceCount: profile.evidenceCount,
      },
      status: 'inferred' as const, source: 'learning-engine.v1' as const,
      confidence: profile.confidence, createdAt: profile.updatedAt, expiresAt: null,
    }));
    const batch = { version: '1' as const, observations };
    if (!Value.Check(BrainObservationBatchSchema, batch)) throw new LearningError('INVALID_REPOSITORY_DATA', 'Brain observation bridge output failed v1 validation.');
    return batch;
  }
}

export function reduceMastery(current: MasteryProfile | undefined, assessment: AssessmentResult): MasteryProfile {
  const prior = current ?? {
    version: '1' as const, subjectId: assessment.subjectId, skillId: assessment.skillId,
    alpha: 2, beta: 2, evidenceCount: 0, weightedEvidence: 0, mastery: 0.5,
    confidence: 0, level: 'unassessed' as const, correctStreak: 0, misconceptions: [],
    createdAt: assessment.assessedAt, updatedAt: assessment.assessedAt, nextReviewAt: null,
  };
  if (prior.subjectId !== assessment.subjectId || prior.skillId !== assessment.skillId) throw new LearningError('INVALID_REPOSITORY_DATA', 'Repository profile key does not match the assessment skill.');
  const difficultyWeight = assessment.difficulty === 'easy' ? 0.8 : assessment.difficulty === 'challenging' ? 1.2 : 1;
  const hintWeight = assessment.hintsUsed > 0 ? 0.5 : 1;
  const weight = difficultyWeight * hintWeight;
  const score = assessment.outcome === 'correct' ? 1 : assessment.outcome === 'partial' ? 0.5 : 0;
  const alpha = prior.alpha + (weight * score);
  const beta = prior.beta + (weight * (1 - score));
  const evidenceCount = prior.evidenceCount + 1;
  const weightedEvidence = prior.weightedEvidence + weight;
  const mastery = alpha / (alpha + beta);
  const confidence = 1 - Math.exp(-weightedEvidence / 5);
  const correctStreak = assessment.outcome === 'correct' && assessment.hintsUsed === 0 ? prior.correctStreak + 1 : 0;
  const level = masteryLevel(mastery, evidenceCount, confidence);
  const intervalDays = assessment.outcome === 'incorrect' ? 1
    : assessment.outcome === 'partial' || assessment.hintsUsed > 0 ? 2
      : [1, 3, 7, 14, 30, 60][Math.min(correctStreak - 1, 5)] ?? 60;
  const misconceptions = new Map(prior.misconceptions.map((item) => [item.code, item]));
  for (const code of new Set(assessment.misconceptionCodes ?? [])) {
    const previous = misconceptions.get(code);
    misconceptions.set(code, { code, count: Math.min(1_000_000, (previous?.count ?? 0) + 1), lastSeenAt: assessment.assessedAt });
  }
  const next: MasteryProfile = {
    version: '1', subjectId: assessment.subjectId, skillId: assessment.skillId,
    alpha, beta, evidenceCount, weightedEvidence, mastery, confidence, level, correctStreak,
    misconceptions: [...misconceptions.values()].toSorted((left, right) => right.count - left.count || right.lastSeenAt.localeCompare(left.lastSeenAt)).slice(0, 32),
    createdAt: prior.createdAt, updatedAt: assessment.assessedAt,
    nextReviewAt: new Date(Date.parse(assessment.assessedAt) + intervalDays * DAY_MS).toISOString(),
  };
  if (evidenceCount > 1_000_000) throw new LearningError('INVALID_ASSESSMENT', 'Assessment evidence limit has been reached for this skill.');
  if (!Value.Check(MasteryProfileSchema, next)) throw new LearningError('INVALID_ASSESSMENT', 'Assessment produced invalid mastery state.');
  return next;
}

function validateAssessment(value: unknown): AssessmentResult {
  if (!Value.Check(AssessmentResultSchema, value) || !Number.isFinite(Date.parse((value as AssessmentResult).assessedAt))) {
    throw new LearningError('INVALID_ASSESSMENT', 'Assessment result does not match Learning contract v1.');
  }
  const assessment = value as AssessmentResult;
  if (new Set(assessment.misconceptionCodes ?? []).size !== (assessment.misconceptionCodes ?? []).length) {
    throw new LearningError('INVALID_ASSESSMENT', 'Misconception codes must be unique within one assessment.');
  }
  return { ...assessment, ...(assessment.misconceptionCodes ? { misconceptionCodes: [...assessment.misconceptionCodes] } : {}) };
}

function masteryLevel(score: number, evidenceCount: number, confidence: number): MasteryLevel {
  if (evidenceCount === 0) return 'unassessed';
  if (score < 0.45) return 'foundational';
  if (score < 0.65) return 'developing';
  if (score < 0.82) return 'secure';
  return evidenceCount >= 3 && confidence >= 0.45 ? 'mastered' : 'secure';
}

function brainLevel(level: MasteryLevel): 'beginner' | 'developing' | 'proficient' {
  if (level === 'foundational') return 'beginner';
  if (level === 'developing') return 'developing';
  return 'proficient';
}

function assertScope(scopeId: string): void {
  if (typeof scopeId !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(scopeId)) throw new LearningError('INVALID_SCOPE', 'Host learner scope ID is invalid.');
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Learning operation was cancelled.');
}

function freezeProfile(profile: MasteryProfile): MasteryProfile {
  // Runtime immutability is stronger than the mutable TypeBox static type; callers only read it.
  return Object.freeze({
    ...profile,
    misconceptions: Object.freeze(profile.misconceptions.map((item) => Object.freeze({ ...item }))),
  }) as unknown as MasteryProfile;
}

function stableId(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(value)) {
    hash ^= BigInt(byte);
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}
