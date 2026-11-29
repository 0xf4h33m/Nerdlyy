import type { Challenge, ChallengeBank, ChallengeTest } from '../engines/types';
import rawData from './data/cs-arena-public.json';

interface RawChallengeBank {
  count: number;
  tierOrder: Record<string, number>;
  challenges: Challenge[];
}

const raw = rawData as unknown as RawChallengeBank;

const challenges = raw.challenges.slice();
const byId: Record<string, Challenge> = {};
for (const challenge of challenges) {
  byId[challenge.id] = challenge;
}

function byDifficulty(difficulty: string): Challenge[] {
  return challenges.filter((challenge) => challenge.difficulty === difficulty);
}

function byChapter(chapter: string): Challenge[] {
  return challenges.filter((challenge) => challenge.chapter === chapter);
}

function forTopic(topic: string): Challenge[] {
  const wanted = String(topic || '').toLowerCase();
  return challenges.filter((challenge) =>
    (challenge.topics ?? []).some((item) => String(item).toLowerCase() === wanted),
  );
}

function topics(): string[] {
  const set = new Set<string>();
  for (const challenge of challenges) {
    for (const topic of challenge.topics ?? []) set.add(topic);
  }
  return [...set].sort();
}

export const challengeBank: ChallengeBank = {
  all: challenges,
  byId,
  count: challenges.length,
  byDifficulty,
  byChapter,
  forTopic,
  topics,
  tierOrder: raw.tierOrder,
};

/**
 * Arena rounds judge stdout against a plain expected string. Function-style
 * challenges need a probe harness, which is incompatible with sharing a
 * sanitised challenge between players, so they stay out of the pool.
 */
export function poolUsable(challenge: Challenge | null | undefined): boolean {
  if (!challenge) return false;
  if (challenge.probe != null && String(challenge.probe).trim()) return false;
  if (!Array.isArray(challenge.tests) || challenge.tests.length === 0) return false;
  return challenge.tests.every(
    (test) => typeof test.expect === 'string' && !(test.probe != null && String(test.probe).trim()),
  );
}

export function arenaPool(difficulty?: string, topic?: string): Challenge[] {
  let pool = challenges.filter(poolUsable);
  if (difficulty) {
    const tiered = pool.filter((challenge) => challenge.difficulty === difficulty);
    if (tiered.length > 0) pool = tiered;
  }
  if (topic) {
    const topicPool = pool.filter((challenge) =>
      (challenge.topics ?? []).some((item) => item.toLowerCase() === topic.toLowerCase()),
    );
    if (topicPool.length > 0) pool = topicPool;
  }
  return pool;
}

export function randomPoolChallenge(difficulty?: string, topic?: string): Challenge | null {
  const pool = arenaPool(difficulty, topic);
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Host-side copy of a pool challenge. Reference solutions and probes never
 * leave the host browser, and hidden tests stay hidden from the UI.
 */
export function challengeFromPool(challenge: Challenge): Challenge {
  const tests: ChallengeTest[] = (challenge.tests ?? []).map((test) => ({
    name: test.name || 'Test',
    stdin: test.stdin || '',
    expect: test.expect,
    match: test.match || 'exact',
    hidden: Boolean(test.hidden),
  }));
  return {
    id: challenge.id,
    num: challenge.num,
    title: challenge.title,
    chapter: challenge.chapter,
    topics: challenge.topics,
    difficulty: challenge.difficulty,
    xp: challenge.xp,
    brief: challenge.brief,
    hint: challenge.hint || '',
    starter: challenge.starter || '',
    tests,
    probe: null,
    solution: undefined,
  };
}

export function stripChallengeSolution(challenge: Challenge): Challenge {
  const clean: Challenge = { ...challenge };
  delete clean.solution;
  delete clean.probe;
  clean.tests = (clean.tests ?? []).map((test) => {
    const next: ChallengeTest = { ...test };
    delete next.probe;
    return next;
  });
  return clean;
}
