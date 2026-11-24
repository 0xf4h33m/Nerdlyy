import { LearningError } from '../errors.js';
import type { AssessmentResult, LearningRepository, MasteryProfile } from '../contracts.js';

/** Deterministic non-durable adapter for tests, examples, and local fixtures only. */
export class MemoryLearningRepository implements LearningRepository {
  readonly #profiles = new Map<string, MasteryProfile>();
  readonly #assessments = new Map<string, AssessmentResult>();
  #tail: Promise<void> = Promise.resolve();

  async transactAssessment(
    scopeId: string,
    assessment: AssessmentResult,
    reduce: (current: MasteryProfile | undefined) => MasteryProfile,
    signal?: AbortSignal,
  ): Promise<{ readonly duplicate: boolean; readonly profile: MasteryProfile }> {
    let release!: () => void;
    const previous = this.#tail;
    this.#tail = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Repository transaction was cancelled.');
      const assessmentKey = `${JSON.stringify(scopeId)}\u001f${assessment.assessmentId}`;
      const existing = this.#assessments.get(assessmentKey);
      if (existing) {
        if (JSON.stringify(existing) !== JSON.stringify(assessment)) throw new LearningError('DUPLICATE_ASSESSMENT', 'Assessment ID was already committed with different data.');
        const profile = this.#profiles.get(profileKey(scopeId, existing.subjectId, existing.skillId));
        if (!profile) throw new LearningError('INVALID_REPOSITORY_DATA', 'Committed assessment is missing its mastery profile.');
        return { duplicate: true, profile: clone(profile) };
      }
      const key = profileKey(scopeId, assessment.subjectId, assessment.skillId);
      const current = this.#profiles.get(key);
      const next = reduce(current ? clone(current) : undefined);
      this.#profiles.set(key, clone(next));
      this.#assessments.set(assessmentKey, clone(assessment));
      return { duplicate: false, profile: clone(next) };
    } finally { release(); }
  }

  async listProfiles(scopeId: string, limit: number, signal?: AbortSignal): Promise<readonly MasteryProfile[]> {
    if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Repository query was cancelled.');
    const prefix = `${JSON.stringify(scopeId)}\u001f`;
    return [...this.#profiles.entries()]
      .filter(([key]) => key.startsWith(prefix))
      .map(([, value]) => clone(value))
      .toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.skillId.localeCompare(right.skillId))
      .slice(0, limit);
  }

  async countAssessments(scopeId: string, signal?: AbortSignal): Promise<number> {
    if (signal?.aborted) throw new LearningError('REQUEST_CANCELLED', 'Repository query was cancelled.');
    const prefix = `${JSON.stringify(scopeId)}\u001f`;
    return [...this.#assessments.keys()].filter((key) => key.startsWith(prefix)).length;
  }
}

function profileKey(scopeId: string, subjectId: string, skillId: string): string {
  return `${JSON.stringify(scopeId)}\u001f${subjectId}\u001f${skillId}`;
}

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
