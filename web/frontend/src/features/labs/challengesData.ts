import { runPythonCode } from '../studio/pythonRunner';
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
): Promise<TestCaseOutcome[]> {
  const results: TestCaseOutcome[] = [];

  for (const test of challenge.tests) {
    const run = await runPythonCode(userCode, {
      stdin: test.stdin,
      timeoutMs: 6000,
    });
    const normalizedGot = run.output.trim();
    const normalizedExpected = test.expect.trim();
    const passed = run.ok && !run.timedOut && normalizedGot === normalizedExpected;

    results.push({
      name: test.name,
      passed,
      got: normalizedGot,
      expected: normalizedExpected,
      error: run.ok ? undefined : run.error,
      hidden: test.hidden,
    });
  }

  return results;
}
