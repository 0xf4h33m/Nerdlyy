import rawComputerPracticeBank from '../arena/data/cs-computer-public.json';
import type { Challenge } from '../engines/types';

const computerPracticeChallenges = (rawComputerPracticeBank as unknown as { challenges: Challenge[] }).challenges;

export const computerPracticeById: Record<string, Challenge> = Object.fromEntries(
  computerPracticeChallenges.map((challenge) => [challenge.id, challenge]),
);

export function getComputerPracticeChallenge(
  id: string,
  arenaById: Record<string, Challenge>,
): Challenge | undefined {
  return arenaById[id] ?? computerPracticeById[id];
}

export function getComputerPracticeOnlyIds(arenaIds: Iterable<string>): string[] {
  const arenaIdSet = new Set(arenaIds);
  return computerPracticeChallenges
    .map((challenge) => challenge.id)
    .filter((id) => !arenaIdSet.has(id));
}
