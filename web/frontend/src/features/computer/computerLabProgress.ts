export interface ComputerChallengeProgress {
  solved: boolean;
  attempts: number;
  at: number;
  difficulty: string;
  bestScore: number;
}

export interface SubjectProgressDocument {
  [key: string]: unknown;
  csChallenges?: Record<string, Partial<ComputerChallengeProgress>>;
  xp?: number;
  xpLog?: Array<{ n: number; reason: string; at: number }>;
  activity?: Record<string, number>;
  streak?: { current: number; best: number; lastDay: string };
  events?: Record<string, number>;
}

export interface ChallengeProgressUpdate {
  document: SubjectProgressDocument;
  newlySolved: boolean;
}

export const COMPUTER_LABS_PROGRESS_KEY = 'nerdlyy-progress-v1';
export const COMPUTER_LABS_CODE_KEY = 'nerdlyy-computer-labs-code-v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function emptyProgress(): SubjectProgressDocument {
  return { csChallenges: {}, xp: 0, xpLog: [], activity: {}, events: {} };
}

/** Reuses the legacy document so the old Physics iframe and new Computer Labs share progress safely. */
export function readSubjectProgress(): SubjectProgressDocument {
  try {
    const raw = window.localStorage.getItem(COMPUTER_LABS_PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyProgress();
    return {
      ...parsed,
      csChallenges: isRecord(parsed.csChallenges)
        ? parsed.csChallenges as Record<string, Partial<ComputerChallengeProgress>>
        : {},
      xp: Number(parsed.xp) || 0,
      xpLog: Array.isArray(parsed.xpLog) ? parsed.xpLog as SubjectProgressDocument['xpLog'] : [],
      activity: isRecord(parsed.activity) ? parsed.activity as Record<string, number> : {},
      events: isRecord(parsed.events) ? parsed.events as Record<string, number> : {},
    };
  } catch {
    return emptyProgress();
  }
}

export function writeSubjectProgress(document: SubjectProgressDocument): void {
  try {
    window.localStorage.setItem(COMPUTER_LABS_PROGRESS_KEY, JSON.stringify(document));
  } catch {
    // Storage may be unavailable; local practice must still work for this visit.
  }
}

export function readChallengeDrafts(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(COMPUTER_LABS_CODE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return {};
    const drafts: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') drafts[key] = value;
    }
    return drafts;
  } catch {
    return {};
  }
}

export function writeChallengeDrafts(drafts: Record<string, string>): void {
  try {
    window.localStorage.setItem(COMPUTER_LABS_CODE_KEY, JSON.stringify(drafts));
  } catch {
    // Editing and running code still works for this visit.
  }
}

function mergeValue(current: unknown, incoming: unknown): unknown {
  if (Array.isArray(current) && Array.isArray(incoming)) {
    const values = new Map<string, unknown>();
    for (const value of [...current, ...incoming]) {
      try {
        values.set(JSON.stringify(value), value);
      } catch {
        // Ignore a malformed value rather than breaking progress recovery.
      }
    }
    return [...values.values()];
  }
  if (isRecord(current) && isRecord(incoming)) {
    const result: Record<string, unknown> = { ...current };
    for (const [key, value] of Object.entries(incoming)) {
      result[key] = key in current ? mergeValue(current[key], value) : value;
    }
    return result;
  }
  if (typeof current === 'number' && typeof incoming === 'number') {
    return Math.max(current, incoming);
  }
  if (typeof current === 'boolean' && typeof incoming === 'boolean') {
    return current || incoming;
  }
  return incoming ?? current;
}

/** Merge account data and device data without losing solved flags or attempt counts. */
export function mergeSubjectProgress(
  accountProgress: SubjectProgressDocument,
  deviceProgress: SubjectProgressDocument,
): SubjectProgressDocument {
  return mergeValue(accountProgress, deviceProgress) as SubjectProgressDocument;
}

/** Upload only the Computer Science progress fields this feature owns. */
export function computerLabsSyncPayload(document: SubjectProgressDocument): SubjectProgressDocument {
  return {
    csChallenges: document.csChallenges ?? {},
    xp: document.xp ?? 0,
    xpLog: document.xpLog ?? [],
    activity: document.activity ?? {},
    streak: document.streak ?? { current: 0, best: 0, lastDay: '' },
    events: document.events ?? {},
  };
}

function localDay(date: Date): string {
  return String(date.getFullYear()) + '-' +
    String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0');
}

function addXp(
  document: SubjectProgressDocument,
  amount: number,
  reason: string,
  at: number,
): void {
  document.xp = Math.max(0, Number(document.xp) || 0) + amount;
  const log = Array.isArray(document.xpLog) ? [...document.xpLog] : [];
  log.push({ n: amount, reason, at });
  document.xpLog = log.slice(-120);
}

function touchSolvedChallenge(document: SubjectProgressDocument, at: number): void {
  const date = new Date(at);
  const today = localDay(date);
  const activity = { ...(document.activity ?? {}) };
  const firstToday = !activity[today];
  activity[today] = (activity[today] ?? 0) + 1;

  const days = Object.keys(activity).sort();
  while (days.length > 400) {
    const oldest = days.shift();
    if (oldest) delete activity[oldest];
  }
  document.activity = activity;

  if (firstToday) addXp(document, 10, 'Daily study bonus', at);

  const previous = document.streak ?? { current: 0, best: 0, lastDay: '' };
  if (previous.lastDay !== today) {
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    const current = previous.lastDay === localDay(yesterday) ? previous.current + 1 : 1;
    document.streak = {
      current,
      best: Math.max(previous.best, current),
      lastDay: today,
    };
  }

  document.events = {
    ...(document.events ?? {}),
    'cs-challenge': (document.events?.['cs-challenge'] ?? 0) + 1,
  };
}

export function recordComputerChallengeAttempt(
  previous: SubjectProgressDocument,
  challenge: { id: string; difficulty: string; xp?: number },
  score: number,
  completed: boolean,
): ChallengeProgressUpdate {
  const now = Date.now();
  const challenges = { ...(previous.csChallenges ?? {}) };
  const old = challenges[challenge.id] ?? {};
  const wasSolved = Boolean(old.solved);
  const newlySolved = completed && !wasSolved;

  challenges[challenge.id] = {
    ...old,
    attempts: Math.max(0, Number(old.attempts) || 0) + 1,
    solved: wasSolved || completed,
    at: newlySolved ? now : Number(old.at) || 0,
    difficulty: challenge.difficulty || old.difficulty || '',
    bestScore: Math.max(Number(old.bestScore) || 0, Math.min(100, Math.max(0, score))),
  };

  const document: SubjectProgressDocument = {
    ...previous,
    csChallenges: challenges,
  };

  if (newlySolved) {
    touchSolvedChallenge(document, now);
    addXp(document, Math.max(1, Number(challenge.xp) || 10), 'Challenge solved (' + challenge.difficulty + ')', now);
  }

  return { document, newlySolved };
}

export function challengeProgressCounts(document: SubjectProgressDocument): {
  solved: number;
  attempted: number;
} {
  const records = Object.values(document.csChallenges ?? {});
  return {
    solved: records.filter((record) => Boolean(record.solved)).length,
    attempted: records.filter((record) => (Number(record.attempts) || 0) > 0).length,
  };
}
