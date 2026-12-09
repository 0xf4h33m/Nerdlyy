import { describe, expect, it } from 'vitest';
import { mergeStudyProgress } from './studyProgress';

describe('study progress normalization', () => {
  it('keeps quiz and XP history within their limits after cloud merges', () => {
    const quizHistory = Array.from({ length: 720 }, (_, id) => ({ id: String(id), score: 1, total: 1, at: id }));
    const csQuizHistory = Array.from({ length: 640 }, (_, id) => ({ id: String(id), score: 1, total: 1, at: id }));
    const xpLog = Array.from({ length: 180 }, (_, at) => ({ n: 1, reason: 'test', at }));
    const merged = mergeStudyProgress({ quizHistory: [], csQuizHistory: [], xpLog: [] }, { quizHistory, csQuizHistory, xpLog });
    expect(merged.quizHistory).toHaveLength(500);
    expect(merged.quizHistory?.[0]?.id).toBe('220');
    expect(merged.csQuizHistory).toHaveLength(500);
    expect(merged.csQuizHistory?.[0]?.id).toBe('140');
    expect(merged.xpLog).toHaveLength(120);
    expect(merged.xpLog?.[0]?.at).toBe(60);
  });
});
