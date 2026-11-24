import { describe, expect, it } from 'vitest';
import { Value } from 'typebox/value';
import { BrainObservationBatchSchema, LearningEngine, MemoryLearningRepository, type AssessmentResult } from '../src/index.js';

function assessment(assessmentId: string, outcome: AssessmentResult['outcome'] = 'correct', options: Partial<AssessmentResult> = {}): AssessmentResult {
  return {
    version: '1', assessmentId, subjectId: options.subjectId ?? 'physics', skillId: options.skillId ?? 'projectile-motion',
    outcome, difficulty: options.difficulty ?? 'standard', hintsUsed: options.hintsUsed ?? 0,
    ...(options.misconceptionCodes ? { misconceptionCodes: options.misconceptionCodes } : {}),
    assessedAt: options.assessedAt ?? '2026-11-24T10:00:00.000Z',
  };
}

function engine() {
  const repository = new MemoryLearningRepository();
  return { repository, learning: new LearningEngine({ repository }) };
}

describe('LearningEngine', () => {
  it('updates Bayesian mastery evidence and spaces correct reviews', async () => {
    const { learning } = engine();
    const first = await learning.recordAssessment('student-scope-1', assessment('attempt-0001'));
    expect(first.profile).toMatchObject({ alpha: 3, beta: 2, mastery: 0.6, evidenceCount: 1, correctStreak: 1, level: 'developing' });
    expect(first.profile.nextReviewAt).toBe('2026-11-25T10:00:00.000Z');
    const second = await learning.recordAssessment('student-scope-1', assessment('attempt-0002', 'correct', { assessedAt: '2026-11-24T11:00:00.000Z' }));
    expect(second.profile.nextReviewAt).toBe('2026-11-27T11:00:00.000Z');
    expect(second.profile.correctStreak).toBe(2);
  });

  it('reduces evidence weight for hints and tracks structured misconception codes', async () => {
    const { learning } = engine();
    const withHint = await learning.recordAssessment('student-scope-2', assessment('hint-0001', 'correct', { hintsUsed: 1, misconceptionCodes: ['sign-error'] }));
    expect(withHint.profile.weightedEvidence).toBe(0.5);
    expect(withHint.profile.correctStreak).toBe(0);
    expect(withHint.profile.nextReviewAt).toBe('2026-11-26T10:00:00.000Z');
    const missed = await learning.recordAssessment('student-scope-2', assessment('miss-00001', 'incorrect', { misconceptionCodes: ['sign-error', 'axis-confusion'], assessedAt: '2026-11-25T10:00:00.000Z' }));
    expect(missed.profile.misconceptions).toEqual([
      { code: 'sign-error', count: 2, lastSeenAt: '2026-11-25T10:00:00.000Z' },
      { code: 'axis-confusion', count: 1, lastSeenAt: '2026-11-25T10:00:00.000Z' },
    ]);
    expect(missed.profile.nextReviewAt).toBe('2026-11-26T10:00:00.000Z');
  });

  it('deduplicates assessment IDs atomically and detects conflicting retries', async () => {
    const { learning } = engine();
    const first = await learning.recordAssessment('student-scope-3', assessment('retry-00001'));
    const repeated = await learning.recordAssessment('student-scope-3', assessment('retry-00001'));
    expect(first.duplicate).toBe(false);
    expect(repeated.duplicate).toBe(true);
    expect(repeated.profile.evidenceCount).toBe(1);
    await expect(learning.recordAssessment('student-scope-3', assessment('retry-00001', 'incorrect'))).rejects.toMatchObject({ code: 'DUPLICATE_ASSESSMENT' });
    expect((await learning.getProgress('student-scope-3')).assessmentCount).toBe(1);
  });

  it('serializes concurrent results without lost updates and isolates scopes', async () => {
    const { learning } = engine();
    await Promise.all(Array.from({ length: 24 }, (_, index) => learning.recordAssessment(
      'student-scope-4', assessment(`parallel-${String(index).padStart(5, '0')}`, index % 4 === 0 ? 'incorrect' : 'correct'),
    )));
    const progress = await learning.getProgress('student-scope-4');
    expect(progress.assessmentCount).toBe(24);
    expect(progress.profiles[0]?.evidenceCount).toBe(24);
    expect((await learning.getProgress('student-scope-other')).profiles).toEqual([]);
    expect((await learning.getProgress('student-scope-other')).assessmentCount).toBe(0);
  });

  it('creates deterministic Brain LearnerObservation bridge records and stays below its confidence gate until evidence supports it', async () => {
    const { learning } = engine();
    await learning.recordAssessment('student-scope-5', assessment('bridge-0001'));
    const early = await learning.toBrainObservations('student-scope-5');
    expect(Value.Check(BrainObservationBatchSchema, early)).toBe(true);
    expect(early.observations[0]).toMatchObject({ kind: 'mastery', status: 'inferred', source: 'learning-engine.v1', value: { level: 'developing' } });
    expect(early.observations[0]?.confidence).toBeLessThan(0.85);
    for (let index = 2; index <= 12; index += 1) await learning.recordAssessment('student-scope-5', assessment(`bridge-${String(index).padStart(4, '0')}`));
    const mature = await learning.toBrainObservations('student-scope-5');
    expect(mature.observations[0]?.confidence).toBeGreaterThan(0.85);
    expect(mature.observations[0]?.value.level).toBe('proficient');
    expect(mature.observations[0]?.observationId).toBe(early.observations[0]?.observationId);
  });

  it('builds a deterministic plan for due, weak, strong, and explicitly unassessed skills', async () => {
    const { learning } = engine();
    await learning.recordAssessment('student-scope-6', assessment('due-00001', 'incorrect', { assessedAt: '2026-11-20T00:00:00.000Z' }));
    for (let index = 1; index <= 12; index += 1) await learning.recordAssessment('student-scope-6', assessment(`strong-${String(index).padStart(4, '0')}`, 'correct', { skillId: 'energy-conservation' }));
    const plan = await learning.buildPlan('student-scope-6', {
      now: '2026-11-24T00:00:00.000Z',
      skills: [{ subjectId: 'physics', skillId: 'vectors' }],
    });
    expect(plan.items.map((item) => item.action)).toEqual(['spaced-review', 'baseline-assessment', 'progressive-practice']);
    expect(plan.items[0]).toMatchObject({ skillId: 'projectile-motion', reasonCode: 'review-overdue', priority: 95 });
    expect(plan.items[1]).toMatchObject({ skillId: 'vectors', reasonCode: 'no-assessment-evidence' });
    expect(plan.items[2]).toMatchObject({ skillId: 'energy-conservation', reasonCode: 'mastery-secure' });
  });

  it('rejects malformed inputs and honors pre-aborted requests', async () => {
    const { learning } = engine();
    await expect(learning.recordAssessment('short', assessment('attempt-0001'))).rejects.toMatchObject({ code: 'INVALID_SCOPE' });
    await expect(learning.recordAssessment('student-scope-7', { ...assessment('attempt-0001'), hintsUsed: -1 })).rejects.toMatchObject({ code: 'INVALID_ASSESSMENT' });
    const abort = new AbortController();
    abort.abort();
    await expect(learning.getProgress('student-scope-7', abort.signal)).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
  });
});
