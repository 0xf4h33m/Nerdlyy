export type ArenaModeId = 'race' | 'golf' | 'hp' | 'royale';

export interface ArenaModeConfig {
  id: ArenaModeId;
  label: string;
  code: string;
  tagline: string;
}

export interface ArenaSubmission {
  id: string;
  name: string;
  done: boolean;
  passed: number;
  total: number;
  chars: number;
  timeMs: number;
  hp: number;
  eliminated: boolean;
}

export const ARENA_MODES: Record<ArenaModeId, ArenaModeConfig> = {
  race: {
    id: 'race',
    label: 'Speed Race',
    code: 'SR',
    tagline: 'First solver to pass every test case takes the round.',
  },
  golf: {
    id: 'golf',
    label: 'Code Golf',
    code: 'CG',
    tagline: 'Shortest passing solution wins on character count.',
  },
  hp: {
    id: 'hp',
    label: 'HP Battle',
    code: 'HP',
    tagline: 'Three hearts per player; failing a submission costs one heart.',
  },
  royale: {
    id: 'royale',
    label: 'Battle Royale',
    code: 'BR',
    tagline: 'Each round eliminates the lowest-ranked active solver.',
  },
};

export function countCodeChars(code: string): number {
  return String(code ?? '').replace(/\r\n/g, '\n').length;
}

export function rankSubmissions(subs: ArenaSubmission[]): ArenaSubmission[] {
  return [...subs].sort((a, b) => {
    const aDone = Boolean(a.done && a.passed === a.total && !a.eliminated);
    const bDone = Boolean(b.done && b.passed === b.total && !b.eliminated);
    if (aDone !== bDone) return aDone ? -1 : 1;
    if (aDone && bDone) return (a.timeMs || 0) - (b.timeMs || 0);
    if (b.passed !== a.passed) return b.passed - a.passed;
    if (a.chars !== b.chars) return a.chars - b.chars;
    return a.name.localeCompare(b.name);
  });
}

export function rankGolfSubmissions(subs: ArenaSubmission[]): ArenaSubmission[] {
  return [...subs].sort((a, b) => {
    const aDone = Boolean(a.done && a.passed === a.total && !a.eliminated);
    const bDone = Boolean(b.done && b.passed === b.total && !b.eliminated);
    if (aDone !== bDone) return aDone ? -1 : 1;
    if (aDone && bDone) {
      if (a.chars !== b.chars) return a.chars - b.chars;
      return (a.timeMs || 0) - (b.timeMs || 0);
    }
    if (b.passed !== a.passed) return b.passed - a.passed;
    return a.name.localeCompare(b.name);
  });
}

export function pickRoundWinner(
  mode: ArenaModeId,
  subs: ArenaSubmission[],
): ArenaSubmission | null {
  const active = subs.filter((s) => !s.eliminated);
  if (active.length === 0) return null;

  if (mode === 'golf') {
    const passing = active.filter((s) => s.done && s.passed === s.total);
    if (passing.length === 0) return null;
    return [...passing].sort((a, b) => a.chars - b.chars || a.timeMs - b.timeMs)[0] ?? null;
  }

  if (mode === 'hp') {
    const alive = active.filter((s) => s.hp > 0);
    const solved = alive.filter((s) => s.done && s.passed === s.total);
    if (solved.length === 1) return solved[0] ?? null;
    if (solved.length > 1) {
      return [...solved].sort((a, b) => a.timeMs - b.timeMs)[0] ?? null;
    }
    return null;
  }

  if (mode === 'royale') {
    const remaining = active.filter((s) => !s.eliminated);
    return remaining.length === 1 ? remaining[0] ?? null : null;
  }

  const finishers = active.filter((s) => s.done && s.passed === s.total);
  if (finishers.length === 0) return null;
  return [...finishers].sort((a, b) => a.timeMs - b.timeMs)[0] ?? null;
}

export function applyHpDamage(currentHp: number, passedAll: boolean): number {
  if (passedAll) return currentHp;
  return Math.max(0, currentHp - 1);
}

export function selectRoyaleEliminationId(subs: ArenaSubmission[]): string | null {
  const active = subs.filter((s) => !s.eliminated);
  if (active.length < 2) return null;
  const ranked = rankSubmissions(active);
  return ranked[ranked.length - 1]?.id ?? null;
}
