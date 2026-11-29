'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Clock,
  Copy,
  Crown,
  LogOut,
  RotateCcw,
  Send,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import type {
  ArenaSettings,
  ArenaSubmission,
  ChallengeDifficulty,
  EngineTestResult,
} from '../../engines/types';
import { judgeChallenge } from '../../ide/pythonEngine';
import {
  NerdlyyIDE,
  type IDEExternalRunOptions,
  type IDEExternalRunResult,
} from '../../ide/components/NerdlyyIDE';
import {
  DEFAULT_MAIN_FILE,
  type IDEFile,
  type IDEWorkspace,
} from '../../ide/ideData';
import { arenaFeatureAssets } from '../../../assets/generated/feature-assets/arenaAssets.generated';
import {
  ARENA_CORE,
  applySubmission,
  beginRound,
  createHostRoom,
  decideRound,
  mergeSnapshot,
  payoutFor,
  snapshotRoom,
  type ArenaPlayer,
  type ArenaRoom,
  type ArenaSnapshot,
} from '../arenaMatch';
import {
  arenaPool,
  randomPoolChallenge,
} from '../challengeBank';
import {
  createRoomTransport,
  type RoomTransport,
  type WireMessage,
} from '../roomTransport';
import styles from './LiveArena.module.css';

interface JudgeLine {
  tone: 'meta' | 'ok' | 'error' | 'warn' | 'stdout';
  text: string;
}

interface PayoutLine {
  id: string;
  amount: number;
  reason: string;
}

const PLAYER_ID_KEY = 'nerdlyy-arena-player-id';
const PLAYER_NAME_KEY = 'nerdlyy-arena-player-name';
const COI_KEY = 'nerdlyy-coi-reload';

function readPlayerId(): string {
  if (typeof window === 'undefined') return 'player';
  try {
    const existing = window.localStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id = `p-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `p-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function readPlayerName(): string {
  if (typeof window === 'undefined') return 'Learner';
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) || 'Learner';
  } catch {
    return 'Learner';
  }
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function defaultSettings(): ArenaSettings {
  return {
    mode: 'race',
    difficulty: 'easy',
    topic: '',
    rounds: 1,
    timeLimit: 0,
    stake: 0,
    visibility: 'private',
    maxPlayers: 4,
  };
}

function isStoredIDEFile(value: unknown): value is IDEFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as Partial<IDEFile>;
  return typeof file.id === 'string'
    && typeof file.name === 'string'
    && typeof file.content === 'string';
}

function loadArenaWorkspace(challengeId: string, starter: string): IDEWorkspace {
  const mainFile: IDEFile = {
    ...DEFAULT_MAIN_FILE,
    content: starter,
    stdin: '',
    updatedAt: new Date().toISOString(),
  };

  if (typeof window === 'undefined') {
    return { files: [mainFile], activeFileId: mainFile.id, openTabIds: [mainFile.id] };
  }

  try {
    const saved = window.localStorage.getItem(`nerdlyy-arena-workspace-${challengeId}`);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<IDEWorkspace>;
      const files = Array.isArray(parsed.files)
        ? parsed.files.filter(isStoredIDEFile).slice(0, 40).map((file) => ({
            ...file,
            stdin: typeof file.stdin === 'string' ? file.stdin : '',
            updatedAt: typeof file.updatedAt === 'string' ? file.updatedAt : new Date().toISOString(),
          }))
        : [];
      if (files.length) {
        const activeFileId = files.some((file) => file.id === parsed.activeFileId)
          ? parsed.activeFileId as string
          : files[0].id;
        const openTabIds = Array.isArray(parsed.openTabIds)
          ? parsed.openTabIds.filter((id): id is string => typeof id === 'string' && files.some((file) => file.id === id))
          : [];
        return {
          files,
          activeFileId,
          openTabIds: openTabIds.length ? openTabIds : [activeFileId],
        };
      }
    }

    // Migrate the previous single-file Arena draft into the new IDE workspace.
    const legacyDraft = window.localStorage.getItem(`nerdlyy-arena-draft-${challengeId}`);
    if (legacyDraft !== null) mainFile.content = legacyDraft;
  } catch {
    // A malformed or unavailable draft must never prevent the challenge from opening.
  }

  return { files: [mainFile], activeFileId: mainFile.id, openTabIds: [mainFile.id] };
}

function describeResult(result: EngineTestResult, index: number, total: number): JudgeLine {
  const head = `(${index + 1}/${total}) `;
  if (result.timedOut) return { tone: 'warn', text: `${head}✗ ${result.name} — timed out (infinite loop?)` };
  if (result.error) {
    return {
      tone: 'error',
      text: `${head}✗ ${result.name} — crashed\n${String(result.error).split('\n').slice(0, 4).join('\n')}`,
    };
  }
  if (result.pass) {
    return { tone: 'ok', text: `${head}✓ ${result.name}${result.lenient ? ' — passed (flexible match)' : ''}` };
  }
  const expected = JSON.stringify(String(result.expected ?? '').slice(0, 120));
  const got = JSON.stringify(String(result.got ?? '').slice(0, 120));
  return {
    tone: 'error',
    text: `${head}✗ ${result.name}\nexpected ${expected}\ngot      ${got}`,
  };
}

export function LiveArena() {
  const [selfId] = useState(readPlayerId);
  const [playerName, setPlayerName] = useState(readPlayerName);
  const [settings, setSettings] = useState<ArenaSettings>(defaultSettings);
  const [botCount, setBotCount] = useState(0);
  const [botLevel, setBotLevel] = useState('normal');
  const [joinCode, setJoinCode] = useState('');
  const [lobbyAction, setLobbyAction] = useState<'create' | 'join'>('create');
  const [room, setRoom] = useState<ArenaRoom | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [judging, setJudging] = useState(false);
  const [judgeLog, setJudgeLog] = useState<JudgeLine[]>([]);
  const [editorRevision, setEditorRevision] = useState(0);
  const [lobbyNote, setLobbyNote] = useState('Create a room, join with a 6-character code, or practice against bots.');
  const [transportNote, setTransportNote] = useState('Rooms work across tabs in this browser; Supabase Realtime adds cross-browser play.');
  const [now, setNow] = useState(0);
  const [copied, setCopied] = useState(false);

  const roomRef = useRef<ArenaRoom | null>(null);
  const hostRef = useRef(false);
  const meRef = useRef<ArenaPlayer | null>(null);
  const transportRef = useRef<RoomTransport | null>(null);
  const botTimersRef = useRef<number[]>([]);
  const joinTimeoutRef = useRef<number | null>(null);
  const judgeBusyRef = useRef(false);
  const challengeIdRef = useRef('');

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAYER_NAME_KEY, playerName.trim() || 'Learner');
    } catch {
      // Name persistence is optional.
    }
  }, [playerName]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.crossOriginIsolated) {
      try {
        window.sessionStorage.removeItem(COI_KEY);
      } catch {
        // Isolation is already active.
      }
      return;
    }
    try {
      if (window.sessionStorage.getItem(COI_KEY) === '1') return;
      window.sessionStorage.setItem(COI_KEY, '1');
      window.location.reload();
    } catch {
      // Without storage the reload cannot be made loop-safe.
    }
  }, []);

  const clearBotTimers = useCallback(() => {
    for (const timer of botTimersRef.current) window.clearTimeout(timer);
    botTimersRef.current = [];
  }, []);

  const clearJoinTimeout = useCallback(() => {
    if (joinTimeoutRef.current !== null) {
      window.clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
  }, []);

  const commitRoom = useCallback(
    (next: ArenaRoom) => {
      setNow(Date.now());
      roomRef.current = next;
      setRoom(next);
      if (next.phase !== 'playing') clearBotTimers();
      if (hostRef.current && transportRef.current) {
        transportRef.current.send({ kind: 'state', snapshot: snapshotRoom(next) });
      }
    },
    [clearBotTimers],
  );

  const resetRoom = useCallback(
    (note: string) => {
      clearBotTimers();
      clearJoinTimeout();
      transportRef.current?.close();
      transportRef.current = null;
      roomRef.current = null;
      meRef.current = null;
      hostRef.current = false;
      setIsHost(false);
      setRoom(null);
      setJudgeLog([]);
      setJudging(false);
      judgeBusyRef.current = false;
      challengeIdRef.current = '';
      setLobbyNote(note);
    },
    [clearBotTimers, clearJoinTimeout],
  );

  const leaveRoom = useCallback(() => {
    const current = roomRef.current;
    const me = meRef.current;
    if (current && me) {
      transportRef.current?.send({ kind: 'bye', playerId: me.id });
    }
    resetRoom('Left the room. Create a new one or join with a code.');
  }, [resetRoom]);

  const handleMessage = useCallback(
    (message: WireMessage, from: string) => {
      const current = roomRef.current;
      if (hostRef.current && current) {
        if (message.kind === 'hello') {
          const player = message.player;
          if (!player || typeof player.id !== 'string') return;
          if (current.players[player.id]) {
            transportRef.current?.send({ kind: 'state', snapshot: snapshotRoom(current) });
            return;
          }
          if (Object.keys(current.players).length >= current.settings.maxPlayers) {
            transportRef.current?.send({ kind: 'error', message: 'That room is full.' });
            return;
          }
          const joined: ArenaPlayer = {
            id: player.id,
            name: String(player.name || 'Learner').slice(0, 24),
            host: false,
            bot: false,
            hp: ARENA_CORE.HP_START,
            eliminated: false,
          };
          commitRoom({
            ...current,
            players: { ...current.players, [joined.id]: joined },
          });
          return;
        }
        if (message.kind === 'submit') {
          const incoming = message.submission as ArenaSubmission | undefined;
          if (!incoming || typeof incoming.id !== 'string' || !current.players[incoming.id]) return;
          const next = applySubmission(current, {
            ...incoming,
            name: current.players[incoming.id].name,
          });
          commitRoom(next);
          const decided = decideRound(next, false);
          if (decided) commitRoom(decided);
        }
        return;
      }

      if (message.kind === 'state') {
        const snapshot = message.snapshot as ArenaSnapshot | null;
        if (!snapshot || typeof snapshot.code !== 'string' || !snapshot.players) return;
        const next = mergeSnapshot(snapshot);
        setNow(Date.now());
        clearJoinTimeout();
        roomRef.current = next;
        setRoom(next);
        setSettings(next.settings);
        const me = meRef.current;
        if (me && next.players[me.id]) meRef.current = next.players[me.id];
        setTransportNote('Connected to the host. Every player judges locally with the same tests.');
        return;
      }
      if (message.kind === 'error') {
        resetRoom(message.message || 'The room rejected the connection.');
        return;
      }
      if (message.kind === 'bye' && current && from === current.hostId) {
        resetRoom('The host closed the room.');
      }
    },
    [clearJoinTimeout, commitRoom, resetRoom],
  );

  const openTransport = useCallback(
    (roomCode: string) => {
      const transport = createRoomTransport({
        code: roomCode,
        selfId,
        onMessage: handleMessage,
        onRemoteStatus: (status) => {
          setTransportNote(
            status === 'connected'
              ? 'Supabase Realtime connected — the code now works across browsers.'
              : 'Local room mode — use another tab in this browser (Supabase Realtime unavailable).',
          );
        },
      });
      transportRef.current = transport;
      return transport;
    },
    [handleMessage, selfId],
  );

  const scheduleBots = useCallback(
    (current: ArenaRoom) => {
      clearBotTimers();
      if (!current.challenge || current.phase !== 'playing') return;
      const total = current.challenge.tests.length;
      const duration = current.deadline && current.startedAt
        ? current.deadline - current.startedAt
        : null;
      const bots = Object.values(current.players).filter((player) => player.bot && !player.eliminated);
      bots.forEach((bot, index) => {
        const plan = ARENA_CORE.makeBotPlan(current.botLevel, index);
        let delay = plan.solveMs;
        if (duration) {
          delay = Math.min(delay, plan.willFinish ? duration * 0.82 : duration * Math.min(0.9, plan.stallFrac));
        }
        const partial = Math.max(0, Math.min(total - 1, Math.floor(total * plan.stallFrac * 0.7)));
        const timer = window.setTimeout(() => {
          const live = roomRef.current;
          if (!live || live.phase !== 'playing' || live.round !== current.round) return;
          const player = live.players[bot.id];
          if (!player || player.eliminated) return;
          const chars = plan.willFinish
            ? 70 + Math.round(Math.random() * 70) + index * 8
            : 110 + Math.round(Math.random() * 90);
          const submission: ArenaSubmission = {
            id: bot.id,
            name: bot.name,
            done: plan.willFinish,
            passed: plan.willFinish ? total : partial,
            total,
            chars,
            timeMs: Math.round(delay),
            hp: player.hp,
            eliminated: player.eliminated,
          };
          const next = applySubmission(live, submission);
          commitRoom(next);
          const decided = decideRound(next, false);
          if (decided) commitRoom(decided);
        }, Math.max(900, delay));
        botTimersRef.current.push(timer);
      });
    },
    [clearBotTimers, commitRoom],
  );

  const startRoom = useCallback(
    (demo: boolean) => {
      const validated = ARENA_CORE.validateSettings(settings);
      const challenge = randomPoolChallenge(validated.difficulty, validated.topic);
      if (!challenge) {
        setLobbyNote('No arena-compatible challenge matches those filters. Try another difficulty or topic.');
        return;
      }
      if (roomRef.current) resetRoom('');
      const name = playerName.trim() || 'Learner';
      const wantedBots = demo ? Math.max(2, botCount) : botCount;
      const hostPlayer: ArenaPlayer = {
        id: selfId,
        name,
        host: true,
        bot: false,
        hp: ARENA_CORE.HP_START,
        eliminated: false,
      };
      meRef.current = hostPlayer;
      hostRef.current = true;
      setIsHost(true);
      setSettings(validated);
      setJudgeLog([]);
      challengeIdRef.current = challenge.id;
      const roomCode = ARENA_CORE.makeRoomCode();
      const created = createHostRoom({
        code: roomCode,
        hostId: selfId,
        hostName: name,
        settings: validated,
        challenge,
        botCount: wantedBots,
        botLevel,
        demo: demo || wantedBots > 0,
      });
      openTransport(roomCode);
      commitRoom(created);
      scheduleBots(created);
      setLobbyNote(
        demo
          ? 'Practice match started. The bots judge on their own timers.'
          : 'Room open. Share the code; another tab in this browser can join immediately.',
      );
    },
    [
      botCount,
      botLevel,
      commitRoom,
      openTransport,
      playerName,
      resetRoom,
      scheduleBots,
      selfId,
      settings,
    ],
  );

  const joinRoom = useCallback(() => {
    const roomCode = ARENA_CORE.normalizeCode(joinCode);
    if (!ARENA_CORE.isRoomCode(roomCode)) {
      setLobbyNote('Enter the 6-character room code.');
      return;
    }
    if (roomRef.current) resetRoom('');
    const name = playerName.trim() || 'Learner';
    const me: ArenaPlayer = {
      id: selfId,
      name,
      host: false,
      bot: false,
      hp: ARENA_CORE.HP_START,
      eliminated: false,
    };
    meRef.current = me;
    hostRef.current = false;
    setIsHost(false);
    roomRef.current = null;
    setRoom(null);
    const transport = openTransport(roomCode);
    transport.send({ kind: 'hello', player: me });
    setLobbyNote(`Connecting to ${roomCode}…`);
    clearJoinTimeout();
    joinTimeoutRef.current = window.setTimeout(() => {
      if (roomRef.current) return;
      transportRef.current?.close();
      transportRef.current = null;
      setLobbyNote('No host answered that code. Check the code and that the host tab is still open.');
    }, 6000);
  }, [clearJoinTimeout, joinCode, openTransport, playerName, resetRoom, selfId]);

  const judge = useCallback(async (source: string, options: IDEExternalRunOptions): Promise<IDEExternalRunResult> => {
    const current = roomRef.current;
    const me = meRef.current;
    if (!current || !me || !current.challenge || current.phase !== 'playing') {
      return { success: false, output: 'There is no active Arena round to submit to.', statusText: 'round is not active' };
    }
    if (judgeBusyRef.current) {
      return { success: false, output: 'A submission is already being judged.', statusText: 'already judging' };
    }

    judgeBusyRef.current = true;
    setJudging(true);
    setJudgeLog([]);
    const roundAtJudge = { round: current.round, challengeId: current.challenge.id };
    const startedAt = current.startedAt ?? Date.now();

    try {
      const challengeTimeLimit = current.challenge.timeLimit;
      const selectedTimeLimit = Math.max(1000, options.timeoutMs);
      const timedChallenge = {
        ...current.challenge,
        timeLimit: typeof challengeTimeLimit === 'number'
          ? Math.min(challengeTimeLimit, selectedTimeLimit)
          : selectedTimeLimit,
      };
      const results = await judgeChallenge(timedChallenge, source, (result, index, count) => {
        const line = describeResult(result, index, count);
        // Keep the per-test progress in Arena's result panel. NerdlyyIDE's
        // terminal receives only the final submission summary, so the same
        // detailed test output is not rendered in two places.
        setJudgeLog((previous) => [...previous, line]);
      });

      const afterJudge = roomRef.current;
      if (
        !afterJudge ||
        afterJudge.phase !== 'playing' ||
        afterJudge.round !== roundAtJudge.round ||
        afterJudge.challenge?.id !== roundAtJudge.challengeId
      ) {
        const message = 'The round ended before this submission counted.';
        setJudgeLog((previous) => [...previous, { tone: 'warn', text: message }]);
        return { success: false, output: message, statusText: 'round ended before submission' };
      }

      const total = results.length;
      const passed = results.filter((result) => result.pass).length;
      const allPassed = total > 0 && passed === total;
      const submission: ArenaSubmission = {
        id: me.id,
        name: me.name,
        done: allPassed,
        passed,
        total,
        chars: ARENA_CORE.countChars(source),
        timeMs: Math.max(0, Date.now() - startedAt),
        hp: me.hp,
        eliminated: me.eliminated,
      };
      const roomMessage = allPassed
        ? `★ All ${total} tests passed — ${hostRef.current ? 'submitted to the room' : 'sent to the host'}.`
        : `${passed} of ${total} tests passed — ${hostRef.current ? 'fix and resubmit; the round is still live' : 'sent to the host; you can resubmit'}.`;

      if (hostRef.current) {
        const live = roomRef.current;
        if (!live || live.phase !== 'playing' || live.round !== roundAtJudge.round) {
          const message = 'The round ended before this submission counted.';
          setJudgeLog((previous) => [...previous, { tone: 'warn', text: message }]);
          return { success: false, output: message, statusText: 'round ended before submission' };
        }
        const next = applySubmission(live, submission);
        commitRoom(next);
        const decided = decideRound(next, false);
        if (decided) commitRoom(decided);
      } else {
        const optimistic: ArenaRoom = {
          ...afterJudge,
          submissions: { ...afterJudge.submissions, [me.id]: submission },
        };
        roomRef.current = optimistic;
        setRoom(optimistic);
        transportRef.current?.send({ kind: 'submit', submission });
      }

      return {
        success: allPassed,
        output: roomMessage,
        statusText: `${passed}/${total} tests passed · ${allPassed ? 'submitted' : 'keep working'}`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { success: false, output: message, statusText: 'judge failed' };
    } finally {
      judgeBusyRef.current = false;
      setJudging(false);
    }
  }, [commitRoom]);

  const persistArenaWorkspace = useCallback((workspace: IDEWorkspace) => {
    const challengeId = roomRef.current?.challenge?.id;
    if (!challengeId) return;
    try {
      window.localStorage.setItem(`nerdlyy-arena-workspace-${challengeId}`, JSON.stringify(workspace));
      const activeFile = workspace.files.find((file) => file.id === workspace.activeFileId);
      if (activeFile) {
        window.localStorage.setItem(`nerdlyy-arena-draft-${challengeId}`, activeFile.content);
      }
    } catch {
      // Workspace persistence is optional; the current editor session remains usable.
    }
  }, []);

  const resetArenaWorkspace = useCallback(() => {
    const challengeId = roomRef.current?.challenge?.id;
    if (!challengeId) return;
    try {
      window.localStorage.removeItem(`nerdlyy-arena-workspace-${challengeId}`);
      window.localStorage.removeItem(`nerdlyy-arena-draft-${challengeId}`);
    } catch {
      // Reset still remounts the editor with its starter source.
    }
    setJudgeLog([]);
    setEditorRevision((revision) => revision + 1);
  }, []);

  const nextRound = useCallback(() => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'roundOver') return;
    const challenge = randomPoolChallenge(current.settings.difficulty, current.settings.topic);
    if (!challenge) {
      setLobbyNote('No arena-compatible challenge is available for the next round.');
      return;
    }
    challengeIdRef.current = '';
    const next = beginRound(current, challenge, current.round + 1);
    commitRoom(next);
    scheduleBots(next);
  }, [commitRoom, scheduleBots]);

  const forceEndRound = useCallback(() => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'playing') return;
    const decided = decideRound(current, true);
    if (decided) commitRoom(decided);
  }, [commitRoom]);

  const rematch = useCallback(() => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'matchOver') return;
    const challenge = randomPoolChallenge(current.settings.difficulty, current.settings.topic);
    if (!challenge) {
      setLobbyNote('No arena-compatible challenge is available for a rematch.');
      return;
    }
    const players: Record<string, ArenaPlayer> = {};
    for (const player of Object.values(current.players)) {
      players[player.id] = { ...player, hp: ARENA_CORE.HP_START, eliminated: false };
    }
    challengeIdRef.current = '';
    const reset: ArenaRoom = {
      ...current,
      players,
      submissions: {},
      scores: {},
      streaks: {},
      round: 1,
      phase: 'playing',
      result: null,
      matchWinners: [],
    };
    const next = beginRound(reset, challenge, 1);
    commitRoom(next);
    scheduleBots(next);
  }, [commitRoom, scheduleBots]);

  const copyCode = useCallback(() => {
    const roomCode = roomRef.current?.code;
    if (!roomCode) return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(roomCode).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      });
    }
  }, []);

  const roomPhase = room?.phase;
  const roomDeadline = room?.deadline ?? null;

  useEffect(() => {
    if (roomPhase !== 'playing') return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [roomPhase]);

  useEffect(() => {
    if (!isHost || roomPhase !== 'playing' || !roomDeadline) return;
    const timer = window.setInterval(() => {
      const current = roomRef.current;
      if (!current || current.phase !== 'playing' || !current.deadline) return;
      if (Date.now() >= current.deadline) {
        const decided = decideRound(current, true);
        if (decided) commitRoom(decided);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [commitRoom, isHost, roomDeadline, roomPhase]);

  useEffect(() => {
    const challenge = room?.challenge;
    if (!challenge) return;
    if (challengeIdRef.current === challenge.id) return;
    challengeIdRef.current = challenge.id;
    setJudgeLog([]);
  }, [room?.challenge]);

  useEffect(() => {
    return () => {
      clearBotTimers();
      clearJoinTimeout();
      transportRef.current?.close();
    };
  }, [clearBotTimers, clearJoinTimeout]);

  const topics = useMemo(() => {
    const available = arenaPool(settings.difficulty);
    return [...new Set(available.flatMap((challenge) => challenge.topics ?? []))].sort();
  }, [settings.difficulty]);
  const currentMode = room?.settings.mode ?? settings.mode;
  const modeInfo = ARENA_CORE.MODES[currentMode];
  const players = room
    ? Object.values(room.players).sort((a, b) => {
        const scoreDiff = (room.scores[b.id] || 0) - (room.scores[a.id] || 0);
        if (scoreDiff) return scoreDiff;
        return a.name.localeCompare(b.name);
      })
    : [];
  const totalTests = room?.challenge?.tests.length ?? 0;
  const remaining = room?.deadline ? room.deadline - now : null;
  const payout = room && room.phase === 'matchOver' ? payoutFor(room) : [];

  return (
    <div className={styles.arenaPage}>
      <section className={styles.heroBand}>
        <img className={styles.surfaceArt} src={arenaFeatureAssets.dualToneSurface} alt="" aria-hidden="true" />
        <img className={styles.surfaceArtDark} src={arenaFeatureAssets.darkSurface} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.heroRow}>
            <div>
              <p className={styles.kicker}>Live Arena</p>
              <h1 className={styles.title}>Competitive Python rounds.</h1>
              <p className={styles.intro}>
                The classic Nerdlyy Arena rules — Speed Race, Code Golf, HP Battle and Battle Royale —
                running on the bundled CPython judge. Every player judges locally with the same tests;
                the host aggregates the round.
              </p>
            </div>
            <ButtonLink to="/ide" variant="secondary" icon={<Swords aria-hidden="true" />}>
              Open Python IDE
            </ButtonLink>
          </div>

          {!room && (
            <div className={styles.lobbyTabs} role="group" aria-label="Choose a room action">
              <button
                type="button"
                className={lobbyAction === 'create' ? styles.lobbyTabActive : styles.lobbyTab}
                aria-pressed={lobbyAction === 'create'}
                onClick={() => setLobbyAction('create')}
              >
                <Users size={15} aria-hidden="true" />
                Create a room
              </button>
              <button
                type="button"
                className={lobbyAction === 'join' ? styles.lobbyTabActive : styles.lobbyTab}
                aria-pressed={lobbyAction === 'join'}
                onClick={() => setLobbyAction('join')}
              >
                <ArrowRight size={15} aria-hidden="true" />
                Join with code
              </button>
            </div>
          )}

          {(!room && lobbyAction === 'create') && (
          <div className={styles.modeGrid} role="tablist" aria-label="Arena match modes">
            {(Object.keys(ARENA_CORE.MODES) as Array<keyof typeof ARENA_CORE.MODES>).map((modeKey) => {
              const cfg = ARENA_CORE.MODES[modeKey];
              const active = currentMode === modeKey;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={styles.modeCard + (active ? ' ' + styles.modeCardActive : '')}
                  onClick={() => setSettings((prev) => ({ ...prev, mode: cfg.id }))}
                  disabled={Boolean(room)}
                  title={room ? 'The room mode is fixed once the match starts.' : undefined}
                >
                  <span className={styles.modeTag}>{cfg.icon}</span>
                  <h2 className={styles.modeTitle}>{cfg.label}</h2>
                  <p className={styles.modeDesc}>{cfg.tagline}</p>
                </button>
              );
            })}
          </div>
          )}

          <div className={styles.matchLayout}>
            <section className={styles.panel} aria-label={room ? 'Arena challenge editor' : 'Arena lobby'}>
              {!room && (
                <>
                  <label className={styles.settingsField + ' ' + styles.nameField}>
                    <span>Your name</span>
                    <input
                      className={styles.roomCodeInput}
                      value={playerName}
                      onChange={(event) => setPlayerName(event.target.value.slice(0, 24))}
                      maxLength={24}
                      autoComplete="nickname"
                    />
                  </label>

                  {lobbyAction === 'create' ? (
                    <>
                      <div className={styles.createIntro}>
                        <h2 className={styles.panelTitle}>Set up your match</h2>
                        <p className={styles.modeDesc}>Choose a mode, difficulty and topic. The defaults are ready to play.</p>
                      </div>
                      <div className={styles.settingsGrid}>
                    <label className={styles.settingsField}>
                      <span>Difficulty</span>
                      <select
                        className={styles.settingsSelect}
                        value={settings.difficulty}
                        onChange={(event) => {
                          const difficulty = event.target.value as ChallengeDifficulty;
                          const availableTopics = new Set(
                            arenaPool(difficulty).flatMap((challenge) => challenge.topics ?? [])
                              .map((topic) => topic.toLowerCase()),
                          );
                          setSettings((prev) => ({
                            ...prev,
                            difficulty,
                            topic: prev.topic && availableTopics.has(prev.topic.toLowerCase()) ? prev.topic : '',
                          }));
                        }}
                      >
                        {ARENA_CORE.DIFFICULTIES.map((difficulty) => (
                          <option key={difficulty} value={difficulty}>{difficulty}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>Topic</span>
                      <input
                        className={styles.settingsSelect}
                        list="arena-topic-options"
                        value={settings.topic}
                        onChange={(event) => setSettings((prev) => ({ ...prev, topic: event.target.value }))}
                        onBlur={(event) => {
                          const value = event.currentTarget.value.trim().toLowerCase();
                          setSettings((prev) => ({
                            ...prev,
                            topic: value && topics.includes(value) ? value : '',
                          }));
                        }}
                        placeholder="Any topic"
                        autoComplete="off"
                        aria-label="Search challenge topics"
                      />
                      <small className={styles.fieldHelp}>Suggestions only include topics with Arena-ready challenges for this difficulty.</small>
                      <datalist id="arena-topic-options">
                        {topics.map((topic) => <option key={topic} value={topic} />)}
                      </datalist>
                    </label>
                  </div>

                  <details className={styles.advancedSettings}>
                    <summary>
                      <span>Advanced match settings</span>
                      <small>Rounds, timer, players, bots and XP</small>
                    </summary>
                    <div className={styles.advancedGrid}>
                    <label className={styles.settingsField}>
                      <span>Rounds</span>
                      <select
                        className={styles.settingsSelect}
                        value={settings.rounds}
                        onChange={(event) => setSettings((prev) => ({ ...prev, rounds: Number(event.target.value) }))}
                      >
                        {[1, 2, 3, 4, 5].map((rounds) => (
                          <option key={rounds} value={rounds}>{rounds}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>Round clock</span>
                      <select
                        className={styles.settingsSelect}
                        value={settings.timeLimit}
                        onChange={(event) => setSettings((prev) => ({ ...prev, timeLimit: Number(event.target.value) }))}
                      >
                        {ARENA_CORE.TIMER_OPTIONS.map((minutes) => (
                          <option key={minutes} value={minutes}>{minutes ? `${minutes} min` : 'Untimed'}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>Room size</span>
                      <select
                        className={styles.settingsSelect}
                        value={settings.maxPlayers}
                        onChange={(event) => {
                          const maxPlayers = Number(event.target.value);
                          setSettings((prev) => ({ ...prev, maxPlayers }));
                          setBotCount((prev) => Math.min(prev, maxPlayers - 1));
                        }}
                      >
                        {[2, 3, 4, 5, 6, 7, 8].map((size) => (
                          <option key={size} value={size}>{size} players</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>Bots</span>
                      <select
                        className={styles.settingsSelect}
                        value={Math.min(botCount, settings.maxPlayers - 1)}
                        onChange={(event) => setBotCount(Number(event.target.value))}
                      >
                        {Array.from({ length: settings.maxPlayers }, (_, index) => index).map((count) => (
                          <option key={count} value={count}>{count}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>Bot skill</span>
                      <select
                        className={styles.settingsSelect}
                        value={botLevel}
                        onChange={(event) => setBotLevel(event.target.value)}
                      >
                        {Object.values(ARENA_CORE.BOT_LEVELS).map((level) => (
                          <option key={level.id} value={level.id}>{level.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField}>
                      <span>XP stake</span>
                      <select
                        className={styles.settingsSelect}
                        value={settings.stake}
                        onChange={(event) => setSettings((prev) => ({ ...prev, stake: Number(event.target.value) }))}
                      >
                        {ARENA_CORE.STAKE_OPTIONS.map((stake) => (
                          <option key={stake} value={stake}>{stake ? `${stake} XP` : 'Friendly'}</option>
                        ))}
                      </select>
                    </label>
                    </div>
                  </details>

                  <p className={styles.modeDesc}>
                    {currentMode === 'golf'
                      ? 'Code Golf always gets at least a 2-minute clock so the shortest solution can win.'
                      : currentMode === 'royale'
                        ? 'Battle Royale needs at least 2 rounds; the last active solver wins.'
                        : 'The host owns the clock and decides when an untimed round closes.'}
                  </p>

                  <div className={styles.roomActionGrid}>
                    <Button icon={<Users aria-hidden="true" />} onClick={() => startRoom(false)}>
                      Create room
                    </Button>
                    <Button variant="secondary" icon={<Bot aria-hidden="true" />} onClick={() => startRoom(true)}>
                      Practice against {Math.min(settings.maxPlayers - 1, Math.max(2, botCount))} {Math.min(settings.maxPlayers - 1, Math.max(2, botCount)) === 1 ? 'bot' : 'bots'}
                    </Button>
                  </div>
                  <p className={styles.roomNotice} aria-live="polite">{lobbyNote}</p>
                  <p className={styles.modeDesc} aria-live="polite">{transportNote}</p>
                  </>
                  ) : (
                    <div className={styles.joinPanel}>
                      <h2 className={styles.panelTitle}>Join a room</h2>
                      <p className={styles.modeDesc}>Enter the 6-character invite code shared by the host. You don’t need to change any match settings.</p>
                      <label className={styles.roomLabel} htmlFor="arena-room-code">Room code</label>
                      <div className={styles.joinRow}>
                        <input
                          id="arena-room-code"
                          className={styles.roomCodeInput}
                          value={joinCode}
                          onChange={(event) => setJoinCode(ARENA_CORE.normalizeCode(event.target.value).slice(0, 6))}
                          placeholder="ABC234"
                          autoComplete="off"
                          maxLength={6}
                          inputMode="text"
                          autoCapitalize="characters"
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') joinRoom();
                          }}
                        />
                        <Button
                          icon={<ArrowRight aria-hidden="true" />}
                          onClick={joinRoom}
                          disabled={!ARENA_CORE.isRoomCode(joinCode)}
                        >
                          Join room
                        </Button>
                      </div>
                      <p className={styles.roomNotice} aria-live="polite">{lobbyNote}</p>
                      <p className={styles.modeDesc} aria-live="polite">{transportNote}</p>
                    </div>
                  )}
                </>
              )}

              {room && (
                <>
                  <div className={styles.arenaTopline}>
                    <div>
                      <span className={styles.modeTag}>{modeInfo.icon}</span>
                      <strong className={styles.arenaModeName}>{modeInfo.label}</strong>
                      <span className={styles.roundBadge}>Round {room.round}/{room.settings.rounds}</span>
                    </div>
                    <div className={styles.arenaClock}>
                      <Clock size={15} aria-hidden="true" />
                      {remaining === null ? 'Untimed' : formatClock(remaining)}
                    </div>
                  </div>

                  <div className={styles.challengeCard}>
                    <div className={styles.challengeHeading}>
                      <div>
                        <h2 className={styles.challengeTitle}>{room.challenge?.title ?? 'Preparing challenge…'}</h2>
                        <p className={styles.challengeMeta}>
                          {room.challenge?.difficulty} · {totalTests} tests · {modeInfo.tagline}
                        </p>
                      </div>
                      <Swords size={22} aria-hidden="true" />
                    </div>
                    <p className={styles.challengeBrief}>{room.challenge?.brief ?? 'Waiting for the host to send the round…'}</p>
                    {room.challenge?.hint && (
                      <p className={styles.challengeHint}><strong>Hint:</strong> {room.challenge.hint}</p>
                    )}
                  </div>

                  <div className={styles.arenaShell}>
                    {room.challenge && (
                      <NerdlyyIDE
                        key={`${room.challenge.id}:${editorRevision}`}
                        sourceKey={`arena:${room.challenge.id}:${editorRevision}`}
                        initialWorkspace={loadArenaWorkspace(room.challenge.id, room.challenge.starter || '')}
                        workspaceLabel={`Arena · ${room.challenge.title}`}
                        runLabel={judging ? 'Judging…' : 'Judge & submit'}
                        onWorkspaceChange={persistArenaWorkspace}
                        onRunCode={judge}
                        onResetCode={resetArenaWorkspace}
                      />
                    )}
                    {isHost && (room.phase === 'playing' || room.phase === 'roundOver' || room.phase === 'matchOver') && (
                      <div className={styles.arenaActions}>
                        {room.phase === 'playing' && (
                          <Button variant="ghost" onClick={forceEndRound}>
                            End round
                          </Button>
                        )}
                        {room.phase === 'roundOver' && (
                          <Button icon={<ArrowRight aria-hidden="true" />} onClick={nextRound}>
                            Next round
                          </Button>
                        )}
                        {room.phase === 'matchOver' && (
                          <Button icon={<RotateCcw aria-hidden="true" />} onClick={rematch}>
                            Rematch
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {judgeLog.length > 0 && (
                    <div className={styles.judgeLog} aria-live="polite">
                      {judgeLog.map((line, index) => (
                        <p key={`${index}-${line.text.slice(0, 20)}`} className={styles[`log${line.tone[0].toUpperCase()}${line.tone.slice(1)}`]}>
                          {line.text}
                        </p>
                      ))}
                    </div>
                  )}

                  {room.result && (
                    <div className={styles.resultCard}>
                      <h3 className={styles.resultTitle}>
                        {room.result.isLast
                          ? room.matchWinners.length > 0
                            ? `Match winner: ${room.matchWinners.map((id) => room.players[id]?.name ?? 'Player').join(' & ')}`
                            : 'Match drawn'
                          : `Round ${room.result.round} result`}
                      </h3>
                      {room.result.winnerId ? (
                        <p className={styles.resultNote}>
                          <Crown size={15} aria-hidden="true" />
                          {room.players[room.result.winnerId]?.name ?? 'Player'} won the round
                          {room.result.eliminatedId
                            ? ` · ${room.players[room.result.eliminatedId]?.name ?? 'A player'} was eliminated`
                            : ''}
                        </p>
                      ) : (
                        <p className={styles.resultNote}>
                          {room.result.eliminatedId
                            ? `${room.players[room.result.eliminatedId]?.name ?? 'A player'} was eliminated`
                            : 'No round winner — draw or timeout.'}
                        </p>
                      )}
                      <ol className={styles.podium}>
                        {room.result.placements.map((placement, index) => (
                          <li key={placement.id} className={styles.podiumRow}>
                            <span className={styles.podiumPlace}>{index + 1}</span>
                            <strong>{room.players[placement.id]?.name ?? placement.name}</strong>
                            <span>
                              {placement.done && placement.passed === placement.total
                                ? 'solved'
                                : `${placement.passed}/${placement.total}`}
                              {room.settings.mode === 'golf' && placement.done
                                ? ` · ${placement.chars} chars`
                                : ` · ${(placement.timeMs / 1000).toFixed(1)}s`}
                            </span>
                          </li>
                        ))}
                      </ol>
                      {room.phase === 'matchOver' && payout.length > 0 && (
                        <ul className={styles.payoutList}>
                          {payout.map((line: PayoutLine) => (
                            <li key={line.id}>
                              <span>{room.players[line.id]?.name ?? line.id}</span>
                              <strong className={line.amount >= 0 ? styles.payoutWin : styles.payoutLoss}>
                                {line.amount >= 0 ? '+' : ''}{line.amount} XP
                              </strong>
                              <span>{line.reason}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className={styles.modeDesc}>
                        {room.phase === 'roundOver' && isHost
                          ? 'Press Next round when everyone has seen the result.'
                          : room.phase === 'roundOver'
                            ? 'Waiting for the host to start the next round.'
                            : isHost
                              ? 'Rematch keeps the same players and resets scores and hearts.'
                              : 'Waiting for the host to start a rematch.'}
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>

            <aside className={styles.panel} aria-label="Room players and scoreboard">
              {!room && (
                <>
                  <img className={styles.groupProjectIllustration} src={arenaFeatureAssets.groupProject} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                  <h2 className={styles.panelTitle}>How a room works</h2>
                  <ul className={styles.howList}>
                    <li><Swords size={15} aria-hidden="true" /> Everyone receives the same sanitised challenge and tests.</li>
                    <li><Check size={15} aria-hidden="true" /> Each browser judges its own code with CPython/Pyodide.</li>
                    <li><Trophy size={15} aria-hidden="true" /> The host applies the classic mode rules and broadcasts the result.</li>
                    <li><Users size={15} aria-hidden="true" /> Same-browser tabs join instantly; Supabase Broadcast enables other browsers.</li>
                  </ul>
                  <p className={styles.modeDesc}>
                    Arena rooms use 6-character codes (`{ARENA_CORE.CODE_ALPHABET.slice(0, 6)}…`).
                    No account is required for a code-based room.
                  </p>
                </>
              )}

              {room && (
                <>
                  <div className={styles.roomHeader}>
                    <div>
                      <span className={styles.modeTag}>{isHost ? 'HOST' : 'GUEST'}</span>
                      <strong className={styles.roomCode}>{room.code}</strong>
                    </div>
                    <button
                      type="button"
                      className={styles.copyButton}
                      onClick={copyCode}
                      aria-label="Copy room code"
                    >
                      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className={styles.modeDesc}>
                    {players.length}/{room.settings.maxPlayers} players · {room.settings.difficulty}
                    {room.settings.topic ? ` · ${room.settings.topic}` : ''}
                  </p>

                  <h3 className={styles.roomSubheading}>Scoreboard</h3>
                  <ul className={styles.standingsList}>
                    {players.map((player) => {
                      const submission = room.submissions[player.id];
                      const score = room.scores[player.id] || 0;
                      const isMe = player.id === selfId;
                      return (
                        <li
                          key={player.id}
                          className={`${styles.playerRow} ${player.eliminated ? styles.eliminatedRow : ''} ${isMe ? styles.meRow : ''}`}
                        >
                          <div className={styles.playerMain}>
                            <span className={styles.playerName}>
                              {player.name}
                              {player.host ? ' · host' : ''}
                              {player.bot ? ' · bot' : ''}
                              {isMe ? ' · you' : ''}
                            </span>
                            <span className={styles.playerStatus}>
                              {player.eliminated
                                ? 'eliminated'
                                : submission?.done && submission.passed === submission.total
                                  ? 'solved'
                                  : submission
                                    ? `${submission.passed}/${submission.total} tests`
                                    : 'coding'}
                            </span>
                          </div>
                          <div className={styles.playerScore}>
                            {room.settings.mode === 'hp' && (
                              <span className={styles.hearts} aria-label={`${player.hp} hearts`}>
                                {Array.from({ length: ARENA_CORE.HP_START }, (_, index) => (
                                  <span key={index} className={index < player.hp ? styles.heartFull : styles.heartEmpty}>♥</span>
                                ))}
                              </span>
                            )}
                            <strong>{score}</strong>
                            <span className={styles.scoreUnit}>pts</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <p className={styles.roomNotice} aria-live="polite">{lobbyNote}</p>
                  <p className={styles.modeDesc} aria-live="polite">{transportNote}</p>

                  <div className={styles.roomActionGrid}>
                    <Button variant="secondary" icon={<LogOut aria-hidden="true" />} onClick={leaveRoom}>
                      Leave room
                    </Button>
                    <ButtonLink to="/ide" variant="ghost" icon={<Send aria-hidden="true" />}>
                      Open IDE
                    </ButtonLink>
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
