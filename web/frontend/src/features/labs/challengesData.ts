import type { Challenge } from '../engines/types';
import { judgeChallenge } from '../ide/pythonEngine';
import { type PracticeChallenge, type TestCaseOutcome } from './challengeCatalog';

export { PRACTICE_CHALLENGES } from './challengeCatalog';
export type {
  ChallengeTier,
  ChallengeTestCase,
  PracticeChallenge,
  TestCaseOutcome,
} from './challengeCatalog';

export async function evaluateChallenge(
  challenge: PracticeChallenge,
  userCode: string,
  timeoutMs = 12000,
): Promise<TestCaseOutcome[]> {
  const engineChallenge: Challenge = {
    id: challenge.id,
    title: challenge.title,
    difficulty: challenge.tier,
    brief: challenge.brief,
    hint: challenge.hint,
    starter: challenge.starterCode,
    timeLimit: timeoutMs,
    tests: challenge.tests.map((test) => ({
      name: test.name,
      stdin: test.stdin,
      expect: test.expect,
      hidden: test.hidden,
    })),
  };

  const results = await judgeChallenge(engineChallenge, userCode);
  const outcomes: TestCaseOutcome[] = results.map((result) => ({
    name: result.name,
    passed: result.pass,
    got: result.got.trim(),
    expected: result.expected.trim(),
    error: result.error || undefined,
    hidden: result.hidden,
  }));

  if (results.cancelled) {
    outcomes.push({
      name: 'Run stopped',
      passed: false,
      got: '',
      expected: '',
      error: 'Stopped by user',
      cancelled: true,
    });
  }

  return outcomes;
}
