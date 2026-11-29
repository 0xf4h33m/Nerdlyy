export type ChallengeTier = 'starter' | 'easy' | 'medium';

export interface ChallengeTestCase {
  name: string;
  stdin: string;
  expect: string;
  hidden?: boolean;
}

export interface PracticeChallenge {
  id: string;
  title: string;
  moduleId: string;
  tier: ChallengeTier;
  xp: number;
  brief: string;
  hint: string;
  starterCode: string;
  tests: ChallengeTestCase[];
}

export interface TestCaseOutcome {
  name: string;
  passed: boolean;
  got: string;
  expected: string;
  error?: string;
  hidden?: boolean;
  cancelled?: boolean;
}

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'starter-echo',
    title: 'Line Echo',
    moduleId: 'python-intro',
    tier: 'starter',
    xp: 15,
    brief: 'Read one line from standard input and print it unchanged.',
    hint: 'Use line = input().rstrip("\\n") and print(line).',
    starterCode: 'line = input()\n# Print line below\n',
    tests: [
      { name: 'Basic word', stdin: 'Nerdlyy\n', expect: 'Nerdlyy' },
      { name: 'Hidden check', stdin: 'ICS-1\n', expect: 'ICS-1', hidden: true },
    ],
  },
  {
    id: 'starter-sum-two',
    title: 'Sum of Two Integers',
    moduleId: 'python-basics',
    tier: 'starter',
    xp: 25,
    brief: 'Read two integers on separate lines and print their sum.',
    hint: 'Convert each line with int(input().strip()) before adding.',
    starterCode: 'a = int(input().strip())\nb = int(input().strip())\n# Print their sum\n',
    tests: [
      { name: 'Positive pair', stdin: '3\n4\n', expect: '7' },
      { name: 'Negative value', stdin: '10\n-2\n', expect: '8', hidden: true },
    ],
  },
  {
    id: 'easy-pass-check',
    title: 'Pass or Fail Threshold',
    moduleId: 'python-conditionals',
    tier: 'easy',
    xp: 40,
    brief: 'Read an integer score. Print "Pass" if score is 33 or higher, otherwise print "Fail".',
    hint: 'Compare score >= 33 in an if / else block.',
    starterCode: 'score = int(input().strip())\n# Print Pass or Fail\n',
    tests: [
      { name: 'Above pass mark', stdin: '75\n', expect: 'Pass' },
      { name: 'Boundary 33', stdin: '33\n', expect: 'Pass', hidden: true },
      { name: 'Below pass mark', stdin: '28\n', expect: 'Fail', hidden: true },
    ],
  },
];
