import { describe, expect, it } from 'vitest';
import { challengeBank } from '../arena/challengeBank';
import { computerPracticeById, getComputerPracticeChallenge, getComputerPracticeOnlyIds } from './computerPracticeSeo';

describe('Computer practice SEO source', () => {
  it('uses the same 170 challenges rendered by the public practice bank', () => {
    expect(Object.keys(computerPracticeById)).toHaveLength(170);
    expect(new Set(Object.keys(computerPracticeById)).size).toBe(170);
  });

  it('resolves every practice-only challenge that the arena bank does not contain', () => {
    const practiceOnlyIds = getComputerPracticeOnlyIds(Object.keys(challengeBank.byId));
    expect([...practiceOnlyIds].sort()).toEqual(['brutal-013', 'extreme-003', 'extreme-009', 'extreme-011', 'extreme-019']);
    for (const id of practiceOnlyIds) {
      expect(challengeBank.byId[id]).toBeUndefined();
      expect(getComputerPracticeChallenge(id, challengeBank.byId)?.id).toBe(id);
    }
  });

  it('prefers the arena record for overlapping ids and returns no false match', () => {
    const overlappingId = Object.keys(challengeBank.byId)[0];
    expect(getComputerPracticeChallenge(overlappingId, challengeBank.byId)).toBe(challengeBank.byId[overlappingId]);
    expect(getComputerPracticeChallenge('not-a-real-challenge', challengeBank.byId)).toBeUndefined();
  });
});
