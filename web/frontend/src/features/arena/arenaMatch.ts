import arenaCore from './engine/arena-core.js';
import type {
  ArenaCore,
  ArenaSettings,
  ArenaSubmission,
  Challenge,
} from '../engines/types';

export type ArenaPhase = 'connecting' | 'playing' | 'roundOver' | 'matchOver';

export interface ArenaPlayer {
  id: string;
  name: string;
  host: boolean;
  bot: boolean;
  hp: number;
  eliminated: boolean;
}

export interface ArenaRoundResult {
  round: number;
  winnerId: string | null;
  eliminatedId: string | null;
  placements: ArenaSubmission[];
  scores: Record<string, number>;
  streaks: Record<string, number>;
  isLast: boolean;
}

export interface ArenaRoom {
  code: string;
  hostId: string;
  settings: ArenaSettings;
  challenge: Challenge | null;
  round: number;
  phase: ArenaPhase;
  players: Record<string, ArenaPlayer>;
  submissions: Record<string, ArenaSubmission>;
  scores: Record<string, number>;
  streaks: Record<string, number>;
  startedAt: number | null;
  deadline: number | null;
  result: ArenaRoundResult | null;
  matchWinners: string[];
  demo: boolean;
  botLevel: string;
}

const core = arenaCore as ArenaCore;

export const ARENA_CORE = core;

export function emptySubmission(player: ArenaPlayer, total: number): ArenaSubmission {
  return {
    id: player.id,
    name: player.name,
    done: false,
    passed: 0,
    total,
    chars: 0,
    timeMs: 0,
    hp: player.hp,
    eliminated: player.eliminated,
  };
}

export function createHostRoom(options: {
  code: string;
  hostId: string;
  hostName: string;
  settings: ArenaSettings;
  challenge: Challenge;
  botCount: number;
  botLevel: string;
  demo: boolean;
  now?: number;
}): ArenaRoom {
  const now = options.now ?? Date.now();
  const players: Record<string, ArenaPlayer> = {
    [options.hostId]: {
      id: options.hostId,
      name: options.hostName,
      host: true,
      bot: false,
      hp: core.HP_START,
      eliminated: false,
    },
  };
  const limit = Math.min(
    Math.max(0, options.botCount),
    Math.max(0, options.settings.maxPlayers - 1),
  );
  for (let index = 0; index < limit; index += 1) {
    const id = `bot-${index + 1}`;
    players[id] = {
      id,
      name: core.botName(index + 1),
      host: false,
      bot: true,
      hp: core.HP_START,
      eliminated: false,
    };
  }
  return {
    code: options.code,
    hostId: options.hostId,
    settings: options.settings,
    challenge: options.challenge,
    round: 1,
    phase: 'playing',
    players,
    submissions: {},
    scores: {},
    streaks: {},
    startedAt: now,
    deadline: options.settings.timeLimit > 0 ? now + options.settings.timeLimit * 60_000 : null,
    result: null,
    matchWinners: [],
    demo: options.demo,
    botLevel: options.botLevel,
  };
}

export function beginRound(
  room: ArenaRoom,
  challenge: Challenge,
  round: number,
  now = Date.now(),
): ArenaRoom {
  const players: Record<string, ArenaPlayer> = {};
  for (const [id, player] of Object.entries(room.players)) {
    players[id] = room.settings.mode === 'royale'
      ? player
      // Keep match-level elimination: HP-eliminated players used to resurrect
      // with fresh HP at the start of every round.
      : player.eliminated ? player : { ...player, hp: core.HP_START, eliminated: false };
  }
  return {
    ...room,
    players,
    challenge,
    round,
    phase: 'playing',
    submissions: {},
    startedAt: now,
    deadline: room.settings.timeLimit > 0 ? now + room.settings.timeLimit * 60_000 : null,
    result: null,
    matchWinners: [],
  };
}

/** Apply one judged submission. HP damage and golf best-score retention are
 * host-authoritative and mirror the classic Arena rules exactly. */
export function applySubmission(room: ArenaRoom, incoming: ArenaSubmission): ArenaRoom {
  if (room.phase !== 'playing' || !room.challenge) return room;
  const player = room.players[incoming.id];
  if (!player || player.eliminated) return room;

  const total = room.challenge.tests.length;
  // Compare against the AUTHORITATIVE test count: the client claimed its own
  // `incoming.total`, so a tampered submission reported passed === total(=1)
  // for a ten-test challenge and dodged every hidden test.
  const passedAll = incoming.done && incoming.passed === total && total > 0;
  const next: ArenaSubmission = {
    id: player.id,
    name: player.name,
    done: Boolean(incoming.done),
    passed: Math.max(0, Math.min(total, Math.round(incoming.passed || 0))),
    total,
    chars: core.countChars(incoming.code || ''),
    timeMs: Math.max(0, Math.round(incoming.timeMs || 0)),
    hp: player.hp,
    eliminated: player.eliminated,
  };

  if (next.chars === 0 && incoming.chars > 0) next.chars = Math.max(0, Math.round(incoming.chars));

  const players = { ...room.players };
  let kept = next;

  if (room.settings.mode === 'golf') {
    kept = core.golfKeepBest(room.submissions[player.id] ?? null, next);
  } else if (room.settings.mode === 'hp' && !passedAll) {
    const hp = core.hpAfter(player.hp, false);
    players[player.id] = {
      ...player,
      hp,
      eliminated: hp <= 0,
    };
    kept = {
      ...next,
      hp,
      done: hp <= 0 ? true : next.done,
      eliminated: hp <= 0,
    };
  }

  kept = {
    ...kept,
    name: player.name,
    hp: players[player.id].hp,
    eliminated: players[player.id].eliminated,
  };

  return {
    ...room,
    players,
    submissions: { ...room.submissions, [player.id]: kept },
  };
}

export function currentSubmissions(room: ArenaRoom): ArenaSubmission[] {
  const total = room.challenge?.tests.length ?? 0;
  return Object.values(room.players)
    .filter((player) => !player.eliminated)
    .map((player) => room.submissions[player.id] ?? emptySubmission(player, total));
}

function allSubmissions(room: ArenaRoom): ArenaSubmission[] {
  const total = room.challenge?.tests.length ?? 0;
  return Object.values(room.players).map((player) => {
    const sub = room.submissions[player.id] ?? emptySubmission(player, total);
    return { ...sub, eliminated: player.eliminated, hp: player.hp };
  });
}

function placeForMode(room: ArenaRoom, submissions: ArenaSubmission[]): ArenaSubmission[] {
  return room.settings.mode === 'golf'
    ? core.golfPlacements(submissions)
    : core.placeSubmissions(submissions);
}

function finishRound(
  room: ArenaRoom,
  options: {
    winnerId: string | null;
    eliminatedId?: string | null;
    isLast: boolean;
    royaleSurvivors?: string[];
  },
): ArenaRoom {
  const { settings } = room;
  const players = { ...room.players };
  let scores = { ...room.scores };
  const eliminatedId = options.eliminatedId ?? null;

  if (eliminatedId && players[eliminatedId]) {
    players[eliminatedId] = { ...players[eliminatedId], eliminated: true };
    const survivors = options.royaleSurvivors ?? [];
    if (survivors.length > 0) {
      scores = core.royaleSurvivePoints(scores, survivors.filter((id) => players[id]));
    }
  }

  if (options.winnerId) {
    scores = core.applyRoundPoints(
      scores,
      options.winnerId,
      settings.mode,
      Object.keys(players).length,
    );
  }

  const streaks = core.streakUpdate(
    { ...room.streaks },
    options.winnerId,
    Object.keys(players),
  );
  if (options.winnerId) {
    const bonus = core.streakBonus(streaks[options.winnerId]);
    if (bonus > 0) scores[options.winnerId] = (scores[options.winnerId] || 0) + bonus;
  }

  const submissions = allSubmissions({ ...room, players });
  const placements = placeForMode(room, submissions);
  const matchWinners = options.isLast
    ? core.matchWinners(scores).filter((id) => Boolean(players[id]))
    : [];

  return {
    ...room,
    players,
    scores,
    streaks,
    submissions: Object.fromEntries(submissions.map((submission) => [submission.id, submission])),
    phase: options.isLast ? 'matchOver' : 'roundOver',
    deadline: null,
    result: {
      round: room.round,
      winnerId: options.winnerId,
      eliminatedId,
      placements,
      scores,
      streaks,
      isLast: options.isLast,
    },
    matchWinners,
  };
}

/**
 * Host-side round decision. Returns null while the round is still open.
 * `fromTimer` makes race/hp/golf decide even when nobody finished.
 */
export function decideRound(room: ArenaRoom, fromTimer = false): ArenaRoom | null {
  if (room.phase !== 'playing' || !room.challenge) return null;
  const mode = room.settings.mode;
  const all = allSubmissions(room);
  const active = Object.values(room.players).filter((player) => !player.eliminated);
  const activeSubs = all.filter((submission) => !submission.eliminated);
  const isLast = room.round >= room.settings.rounds;

  if (mode === 'race') {
    const winner = core.raceWinner(all);
    const winnerId = winner?.id ?? null;
    if (!winner && !fromTimer) return null;
    return finishRound(room, { winnerId, isLast });
  }

  if (mode === 'golf') {
    if (!fromTimer && !core.allDone(activeSubs)) return null;
    return finishRound(room, { winnerId: core.golfBest(all)?.id ?? null, isLast });
  }

  if (mode === 'hp') {
    const winner = core.hpWinner(all);
    const winnerId = winner?.id ?? null;
    const decided = Boolean(winner) || fromTimer || active.length === 0;
    if (!decided) return null;
    return finishRound(room, { winnerId, isLast });
  }

  const champion = core.royaleChampion(all);
  if (champion) {
    return finishRound(room, { winnerId: champion.id, isLast: true });
  }
  if (!fromTimer && !core.allDone(activeSubs)) return null;

  if (core.royaleNobodyStarted(all)) {
    return finishRound(room, { winnerId: null, isLast });
  }

  const eliminatedId = core.royaleEliminate(all);
  if (!eliminatedId) {
    return finishRound(room, { winnerId: null, isLast });
  }
  const survivors = Object.values(room.players)
    .filter((player) => !player.eliminated && player.id !== eliminatedId)
    .map((player) => player.id);
  const afterElimination = room.players[eliminatedId]
    ? { ...room.players, [eliminatedId]: { ...room.players[eliminatedId], eliminated: true } }
    : room.players;
  const remaining = Object.values(afterElimination).filter((player) => !player.eliminated);
  const championAfter = remaining.length === 1 ? remaining[0] : null;
  return finishRound(room, {
    winnerId: championAfter?.id ?? null,
    eliminatedId,
    isLast: isLast || Boolean(championAfter),
    royaleSurvivors: survivors,
  });
}

/** Snapshot sent between clients: never includes code or reference solutions. */
export type ArenaSnapshot = Omit<ArenaRoom, 'submissions'> & {
  submissions: Record<string, ArenaSubmission>;
};

export function snapshotRoom(room: ArenaRoom): ArenaSnapshot {
  const submissions: Record<string, ArenaSubmission> = {};
  for (const [id, submission] of Object.entries(room.submissions)) {
    submissions[id] = {
      id: submission.id,
      name: submission.name,
      done: submission.done,
      passed: submission.passed,
      total: submission.total,
      chars: submission.chars,
      timeMs: submission.timeMs,
      hp: submission.hp,
      eliminated: submission.eliminated,
    };
  }
  return {
    ...room,
    challenge: room.challenge ? { ...room.challenge, solution: undefined, probe: null, tests: room.challenge.tests?.filter((test: { hidden?: boolean }) => !test.hidden) } : null,
    submissions,
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum;
}

function isValidPlayer(id: string, value: unknown): value is ArenaPlayer {
  if (!isPlainRecord(value)) return false;
  return value.id === id
    && typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 40
    && typeof value.host === 'boolean' && typeof value.bot === 'boolean'
    && isFiniteAtLeast(value.hp, 0) && value.hp <= core.HP_START
    && typeof value.eliminated === 'boolean';
}

function isValidSubmission(id: string, value: unknown): value is ArenaSubmission {
  if (!isPlainRecord(value)) return false;
  return value.id === id
    && typeof value.name === 'string' && value.name.length <= 40
    && typeof value.done === 'boolean'
    && Number.isSafeInteger(value.passed) && Number(value.passed) >= 0
    && Number.isSafeInteger(value.total) && Number(value.total) >= Number(value.passed)
    && Number.isFinite(value.chars) && Number(value.chars) >= 0
    && Number.isFinite(value.timeMs) && Number(value.timeMs) >= 0
    && Number.isFinite(value.hp) && Number(value.hp) >= 0 && Number(value.hp) <= core.HP_START
    && typeof value.eliminated === 'boolean';
}

export function mergeSnapshot(input: ArenaSnapshot): ArenaRoom {
  if (!isPlainRecord(input)
    || typeof input.code !== 'string' || !core.isRoomCode(input.code)
    || typeof input.hostId !== 'string' || !input.hostId.trim()
    || !isPlainRecord(input.settings)
    || !['race', 'golf', 'hp', 'royale'].includes(String(input.settings.mode))
    || !core.DIFFICULTIES.includes(String(input.settings.difficulty))
    || typeof input.settings.topic !== 'string'
    || !isFiniteAtLeast(input.settings.rounds, 1) || !Number.isInteger(input.settings.rounds)
    || !isFiniteAtLeast(input.settings.timeLimit, 0) || !Number.isInteger(input.settings.timeLimit)
    || !isFiniteAtLeast(input.settings.stake, 0)
    || !['public', 'private'].includes(String(input.settings.visibility))
    || !isFiniteAtLeast(input.settings.maxPlayers, 2) || !Number.isInteger(input.settings.maxPlayers) || input.settings.maxPlayers > 32
    || !Number.isInteger(input.round) || Number(input.round) < 1
    || !['connecting', 'playing', 'roundOver', 'matchOver'].includes(String(input.phase))
    || !isPlainRecord(input.players) || !isPlainRecord(input.submissions)
    || !isPlainRecord(input.scores) || !isPlainRecord(input.streaks)
    || !Array.isArray(input.matchWinners)
    || typeof input.demo !== 'boolean' || typeof input.botLevel !== 'string'
    || !(input.startedAt === null || isFiniteAtLeast(input.startedAt, 0))
    || !(input.deadline === null || isFiniteAtLeast(input.deadline, 0))) {
    throw new TypeError('The arena room snapshot is malformed.');
  }

  const players = input.players as Record<string, unknown>;
  const playerIds = Object.keys(players);
  if (!playerIds.length || playerIds.length > input.settings.maxPlayers
    || !players[input.hostId]
    || !isValidPlayer(input.hostId, players[input.hostId])
    || !(players[input.hostId] as ArenaPlayer).host
    || playerIds.some((id) => !isValidPlayer(id, players[id]))
    || playerIds.filter((id) => (players[id] as ArenaPlayer).host).length !== 1) {
    throw new TypeError('The arena snapshot contains invalid players.');
  }
  const validPlayers = players as Record<string, ArenaPlayer>;
  const validScores = input.scores as Record<string, unknown>;
  const validStreaks = input.streaks as Record<string, unknown>;
  if (Object.values(validScores).some((value) => !isFiniteAtLeast(value, 0))
    || Object.values(validStreaks).some((value) => !isFiniteAtLeast(value, 0))) {
    throw new TypeError('The arena snapshot contains invalid player statistics.');
  }
  const rawSubmissions = input.submissions as Record<string, unknown>;
  if (Object.entries(rawSubmissions).some(([id, value]) => !isValidSubmission(id, value))) {
    throw new TypeError('The arena snapshot contains invalid submissions.');
  }
  if ((input.startedAt !== null && !isFiniteAtLeast(input.startedAt, 0))
    || (input.deadline !== null && !isFiniteAtLeast(input.deadline, 0))
    || !input.matchWinners.every((id) => typeof id === 'string' && id.length > 0)) {
    throw new TypeError('The arena snapshot contains invalid round metadata.');
  }

  let challenge: Challenge | null = null;
  if (input.challenge !== null) {
    if (!isPlainRecord(input.challenge)
      || typeof input.challenge.id !== 'string' || !input.challenge.id
      || typeof input.challenge.title !== 'string'
      || typeof input.challenge.brief !== 'string'
      || !core.DIFFICULTIES.includes(String(input.challenge.difficulty))
      || !Array.isArray(input.challenge.tests)
      || input.challenge.tests.some((test) => !isPlainRecord(test)
        || (test.name !== undefined && typeof test.name !== 'string')
        || (test.stdin !== undefined && typeof test.stdin !== 'string')
        || (test.expect !== undefined && test.expect !== null && typeof test.expect !== 'string' && typeof test.expect !== 'number')
        || (test.probe !== undefined && test.probe !== null && typeof test.probe !== 'string'))) {
      throw new TypeError('The arena snapshot contains an invalid challenge.');
    }
    const visibleTests = (input.challenge.tests as Challenge['tests']).filter((test) => !test.hidden);
    challenge = { ...(input.challenge as unknown as Challenge), solution: undefined, probe: null, tests: visibleTests };
  }

  const submissions: Record<string, ArenaSubmission> = {};
  for (const [id, value] of Object.entries(rawSubmissions)) {
    const row = value as ArenaSubmission;
    submissions[id] = {
      id, name: row.name, done: row.done, passed: row.passed, total: row.total,
      chars: row.chars, timeMs: row.timeMs, hp: row.hp, eliminated: row.eliminated,
    };
  }

  return {
    code: input.code,
    hostId: input.hostId,
    settings: input.settings as unknown as ArenaSettings,
    challenge,
    round: input.round as number,
    phase: input.phase as ArenaPhase,
    players: validPlayers,
    submissions,
    scores: validScores as Record<string, number>,
    streaks: validStreaks as Record<string, number>,
    startedAt: input.startedAt as number | null,
    deadline: input.deadline as number | null,
    result: isPlainRecord(input.result) ? input.result as unknown as ArenaRoom['result'] : null,
    matchWinners: input.matchWinners as string[],
    demo: input.demo,
    botLevel: input.botLevel,
  };
}

export function payoutFor(room: ArenaRoom): Array<{ id: string; amount: number; reason: string }> {
  if (room.demo) return [];
  const playerIds = Object.keys(room.players);
  return core.payout(room.settings, room.matchWinners, playerIds);
}
