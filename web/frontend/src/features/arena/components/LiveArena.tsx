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
  Cpu,
  Check,
  Clock,
  Copy,
  Crown,
  LogOut,
  MessageCircle,
  RotateCcw,
  Smile,
  Send,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import localPracticeBank from '../data/cs-computer-public.json';
import type {
  Challenge,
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
  challengeBank,
  randomPoolChallenge,
} from '../challengeBank';
import {
  createRoomTransport,
  type RoomTransport,
  type WireMessage,
} from '../roomTransport';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';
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

interface ClassicChatEvent {
  seq: number;
  createdAt: string;
  message: Record<string, unknown>;
}

const localPracticeChallenges = new Map(
  (localPracticeBank as unknown as { challenges: Challenge[] }).challenges.map((challenge) => [challenge.id, challenge]),
);

const CHAT_EMOJIS = ['😀', '😂', '😍', '🔥', '🎉', '👏', '👍', '❤️', '🤔', '😅', '🚀', '💡'];
const CHAT_REACTIONS = ['👍', '❤️', '😂', '🎉', '🔥', '👏'];

const PLAYER_ID_KEY = 'nerdlyy-arena-player-id';
const PLAYER_NAME_KEY = 'nerdlyy-arena-player-name';
const COI_KEY = 'nerdlyy-coi-reload';
const ACTIVE_ROOM_KEY = 'nerdlyy-arena-active-room';

function readPlayerId(): string {
  if (typeof window === 'undefined') return 'player';
  try {
    // Per-tab identity: one shared localStorage id made every tab claim the
    // same player, so the local transport dropped self-addressed envelopes and
    // two-tab rooms never exchanged messages. sessionStorage is scoped to one
    // tab and still survives a reload, so an in-progress match is not lost.
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY) ?? window.localStorage.getItem(PLAYER_ID_KEY);
    if (existing) {
      window.sessionStorage.setItem(PLAYER_ID_KEY, existing);
      window.localStorage.removeItem(PLAYER_ID_KEY);
      return existing;
    }
    const id = `p-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(PLAYER_ID_KEY, id);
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

function whenChat(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date);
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
  const [roomMotion, setRoomMotion] = useState<'creating' | 'created' | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [judging, setJudging] = useState(false);
  const [judgeLog, setJudgeLog] = useState<JudgeLine[]>([]);
  const [editorRevision, setEditorRevision] = useState(0);
  const [lobbyNote, setLobbyNote] = useState('Create a room, join with a 6-character code, or practice against bots.');
  const [transportNote, setTransportNote] = useState('Play against players in other tabs or invite friends across different devices.');
  const [now, setNow] = useState(0);
  const [copied, setCopied] = useState(false);
  const [chatEvents, setChatEvents] = useState<ClassicChatEvent[]>([]);
  const [serverRoomCode, setServerRoomCode] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatReady, setChatReady] = useState(false);
  const [chatSelfPeerId, setChatSelfPeerId] = useState('');
  const [chatStatus, setChatStatus] = useState('Restoring your room connection…');
  const [chatAuthChecking, setChatAuthChecking] = useState(true);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const chatCursorRef = useRef(0);
  const chatBearerRef = useRef('');
  const chatSelfPeerRef = useRef('');
  const chatMessagesRef = useRef<HTMLDivElement | null>(null);

  const roomRef = useRef<ArenaRoom | null>(null);
  const hostRef = useRef(false);
  const meRef = useRef<ArenaPlayer | null>(null);
  const transportRef = useRef<RoomTransport | null>(null);
  const botTimersRef = useRef<number[]>([]);
  const joinTimeoutRef = useRef<number | null>(null);
  const judgeBusyRef = useRef(false);
  const challengeIdRef = useRef('');
  const workspaceSaveTimerRef = useRef<number | null>(null);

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
      const reloadState = window.sessionStorage.getItem(COI_KEY);
      if (reloadState === '1') {
        window.sessionStorage.setItem(COI_KEY, 'ready');
        return;
      }
      if (reloadState === 'ready') return;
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
      setServerRoomCode('');
      setChatReady(false);
      setChatAuthChecking(false);
      try {
        window.localStorage.removeItem(ACTIVE_ROOM_KEY);
        const url = new URL(window.location.href);
        if (url.searchParams.has('room')) {
          url.searchParams.delete('room');
          window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
        }
      } catch {
        // Room cleanup must not depend on browser storage.
      }
      setChatEvents([]);
      chatBearerRef.current = '';
      chatSelfPeerRef.current = '';
      setChatSelfPeerId('');
      setJudgeLog([]);
      setJudging(false);
      judgeBusyRef.current = false;
      challengeIdRef.current = '';
      setLobbyNote(note);
    },
    [clearBotTimers, clearJoinTimeout],
  );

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
          if (!incoming || typeof incoming.id !== 'string' || incoming.id !== from || !current.players[incoming.id]) return;
          const next = applySubmission(current, {
            ...incoming,
            name: current.players[incoming.id].name,
          });
          commitRoom(next);
          const decided = decideRound(next, false);
          if (decided) commitRoom(decided);
          return;
        }
        if (message.kind === 'bye') {
          // A departing player is removed by SENDER id, never by the (spoofable)
          // playerId field: departed players used to sit on the scoreboard
          // forever because the host ignored this message kind entirely.
          if (current.players[from]) {
            commitRoom({
              ...current,
              players: Object.fromEntries(Object.entries(current.players).filter(([id]) => id !== from)),
            });
          }
          return;
        }
        return;
      }

      if (message.kind === 'state') {
        const snapshot = message.snapshot as ArenaSnapshot | null;
        if (!snapshot || typeof snapshot.code !== 'string' || !snapshot.players) return;
        // Trust only the room's host: once in a room the sender must be the
        // known host; when joining, the sender must be the host named by the
        // snapshot itself. Without this check any tab on the channel could
        // broadcast a fabricated or replayed snapshot and rewrite scores,
        // HP and round state for everyone (state hijack).
        if (current ? from !== current.hostId : from !== snapshot.hostId) return;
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
            status === 'local-only'
              ? 'Local practice only — this room works in tabs on this browser. Cross-device matches use the server judge.'
              : 'Local room transport is unavailable in this browser. Use a server-authoritative room for multiplayer.',
          );
        },
      });
      transportRef.current = transport;
      return transport;
    },
    [handleMessage, selfId],
  );

  const prepareClassicChat = useCallback(async (
    action: 'create' | 'join',
    code: string,
    name: string,
    validated?: ArenaSettings,
  ): Promise<boolean> => {
    setChatAuthChecking(true);
    setChatReady(false);
    setChatEvents([]);
    chatCursorRef.current = 0;
    chatBearerRef.current = '';
    chatSelfPeerRef.current = '';
    setChatSelfPeerId('');
    try {
      const supabase = createSupabaseBrowserClient();
      let { data: { session } } = await supabase.auth.getSession();
      // Supabase SSR cookies can finish hydrating after the Arena component mounts.
      // Attempt a normal token refresh before treating this signed-in browser as anonymous.
      if (!session?.access_token) {
        const refreshed = await supabase.auth.refreshSession();
        session = refreshed.data.session;
      }
      chatBearerRef.current = session?.access_token || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (chatBearerRef.current) headers.Authorization = `Bearer ${chatBearerRef.current}`;

      if (action === 'create') {
        if (!validated) throw new Error('Room settings are missing.');
        const created = await fetch('/api/arena/classic/rooms', {
          method: 'POST', headers,
          body: JSON.stringify({
            code,
            hostName: name.slice(0, 16),
            title: 'Nerdlyy Arena · ' + validated.mode,
            mode: validated.mode,
            difficulty: validated.difficulty,
            rounds: validated.rounds,
            timeLimit: validated.timeLimit,
            stake: validated.stake,
            maxPlayers: validated.maxPlayers,
            visibility: validated.visibility,
          }),
        });
        const createdBody = await created.json() as { error?: string };
        if (!created.ok) throw new Error(createdBody.error || 'Server room registration failed.');
      }

      const joined = await fetch('/api/arena/classic/rooms', {
        method: 'POST', headers,
        body: JSON.stringify({ action: 'join', code, displayName: name.slice(0, 16) }),
      });
      const joinedBody = await joined.json() as { error?: string; membership?: { peerId?: string; cursor?: number; isHost?: boolean } };
      if (!joined.ok || !joinedBody.membership?.peerId) {
        throw new Error(joinedBody.error || 'Could not join the chat room.');
      }
      chatSelfPeerRef.current = joinedBody.membership.peerId;
      setChatSelfPeerId(joinedBody.membership.peerId);
      hostRef.current = joinedBody.membership.isHost === true;
      chatCursorRef.current = 0;
      setServerRoomCode(code);
      try {
        window.localStorage.setItem(ACTIVE_ROOM_KEY, code);
        const url = new URL(window.location.href);
        url.searchParams.set('room', code);
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      } catch {
        // The URL still carries the room code when storage is unavailable.
      }
      setChatAuthChecking(false);
      setChatReady(true);
      setChatStatus('Connected · messages are saved to this room for all members.');
      return true;
    } catch (error) {
      chatBearerRef.current = '';
      setChatReady(false);
      setChatAuthChecking(false);
      setChatStatus(error instanceof Error ? error.message : 'Live chat could not connect.');
      return false;
    }
  }, []);

  const postClassicChatEvent = useCallback(async (type: 'chat' | 'react' | 'bye' | 'ping', payload: Record<string, unknown>) => {
    const token = chatBearerRef.current;
    const code = roomRef.current?.code;
    if (!code) return false;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const response = await fetch('/api/arena/classic/events', {
        method: 'POST',
        headers,
        body: JSON.stringify({ code, type, payload }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || 'Chat event was rejected.');
      return true;
    } catch (error) {
      setChatStatus(error instanceof Error ? error.message : 'Chat is temporarily unavailable.');
      return false;
    }
  }, []);

  const postArenaCommand = useCallback(async (payload: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const token = chatBearerRef.current;
    const code = typeof payload.code === 'string' ? payload.code : roomRef.current?.code;
    if (!code) throw new Error('Join an Arena room before submitting.');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    // Bounded request: a hung request used to hold judgeBusyRef (submit
    // disabled) for as long as the browser keeps the socket open.
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch('/api/arena/classic/command', {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...payload, code }),
        cache: 'no-store',
        signal: controller.signal,
      });
      const body = await response.json() as Record<string, unknown>;
      if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'The Arena server rejected that action.');
      return body;
    } catch (error) {
      if (controller.signal.aborted) throw new Error('The Arena server took too long to answer. Try again in a moment.', { cause: error });
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  const sendChatMessage = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = chatInput.trim().slice(0, 200);
    if (!message || !chatReady) return;
    const sent = await postClassicChatEvent('chat', {
      text: message,
      mid: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });
    if (sent) setChatInput('');
  }, [chatInput, chatReady, postClassicChatEvent]);

  const toggleChatReaction = useCallback(async (message: ClassicChatEvent, emote: string) => {
    if (!chatReady || typeof message.message.mid !== 'string') return;
    const alreadyOn = [...chatEvents].reverse().find((entry) => (
      entry.message.t === 'react'
      && entry.message.mid === message.message.mid
      && entry.message.emote === emote
      && entry.message.from === chatSelfPeerRef.current
    ));
    const on = alreadyOn ? alreadyOn.message.on !== true : true;
    await postClassicChatEvent('react', { mid: message.message.mid, emote, on });
  }, [chatEvents, chatReady, postClassicChatEvent]);

  const leaveRoom = useCallback(() => {
    const current = roomRef.current;
    const me = meRef.current;
    if (current && me && !chatReady) transportRef.current?.send({ kind: 'bye', playerId: me.id });
    if (chatReady) void postClassicChatEvent('bye', {});
    resetRoom('Left the room. Create a new one or join with a code.');
  }, [chatReady, postClassicChatEvent, resetRoom]);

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
    async (demo: boolean) => {
      setRoomMotion('creating');
      const validated = ARENA_CORE.validateSettings(settings);
      const challenge = randomPoolChallenge(validated.difficulty, validated.topic);
      if (!challenge) {
        setRoomMotion(null);
        setLobbyNote('No arena-compatible challenge matches those filters. Try another difficulty or topic.');
        return;
      }
      if (roomRef.current) resetRoom('');
      const name = playerName.trim() || 'Learner';
      const wantedBots = demo ? Math.max(2, botCount) : botCount;
      const roomCode = ARENA_CORE.makeRoomCode();
      const wantsOnlineRoom = !demo && wantedBots === 0;
      const serverReady = wantsOnlineRoom
        ? await prepareClassicChat('create', roomCode, name, validated)
        : false;
      const hostPlayer: ArenaPlayer = {
        id: serverReady ? chatSelfPeerRef.current : selfId,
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
      const created = createHostRoom({
        code: roomCode,
        hostId: hostPlayer.id,
        hostName: name,
        settings: validated,
        challenge,
        botCount: wantedBots,
        botLevel,
        demo: demo || wantedBots > 0 || !serverReady,
      });
      if (serverReady) {
        commitRoom(created);
        setRoomMotion('created');
        try {
          await postArenaCommand({ action: 'start', code: roomCode, challengeId: challenge.id });
          setLobbyNote('Server-authoritative room open. Share the code with signed-in players. Submissions are judged on the server.');
        } catch (error) {
          setRoomMotion(null);
          resetRoom(error instanceof Error ? error.message : 'The server could not start this round.');
          return;
        }
      } else {
        setChatAuthChecking(false);
        setChatStatus('Local practice room. Chat history is not synced across devices.');
        openTransport(roomCode);
        commitRoom(created);
        setRoomMotion('created');
        scheduleBots(created);
        setLobbyNote(
          demo || wantedBots > 0
            ? 'Local practice started. Bot scores are simulated and are not ranked or awarded.'
            : 'Local practice only. Sign in to create a server-authoritative cross-device match.',
        );
      }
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
      prepareClassicChat,
      postArenaCommand,
    ],
  );

  const joinRoom = useCallback(async () => {
    const roomCode = ARENA_CORE.normalizeCode(joinCode);
    if (!ARENA_CORE.isRoomCode(roomCode)) {
      setLobbyNote('Enter the 6-character room code.');
      return;
    }
    if (roomRef.current) resetRoom('');
    const name = playerName.trim() || 'Learner';
    roomRef.current = null;
    setRoom(null);
    const serverReady = await prepareClassicChat('join', roomCode, name);
    if (serverReady) {
      const me: ArenaPlayer = {
        id: chatSelfPeerRef.current,
        name,
        host: hostRef.current,
        bot: false,
        hp: ARENA_CORE.HP_START,
        eliminated: false,
      };
      meRef.current = me;
      setIsHost(hostRef.current);
      setLobbyNote(`Authenticated and joined ${roomCode}. Loading the server's current match state…`);
      return;
    }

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
    const transport = openTransport(roomCode);
    transport.send({ kind: 'hello', player: me });
    setLobbyNote(`Connecting to local practice room ${roomCode}…`);
    clearJoinTimeout();
    joinTimeoutRef.current = window.setTimeout(() => {
      if (roomRef.current) return;
      transportRef.current?.close();
      transportRef.current = null;
      setLobbyNote('No local host answered that code. Sign in for cross-device server-authoritative rooms.');
    }, 6000);
  }, [clearJoinTimeout, joinCode, openTransport, playerName, prepareClassicChat, resetRoom, selfId]);

  const restoreAttemptedRef = useRef(false);

  useEffect(() => {
    if (restoreAttemptedRef.current || typeof window === 'undefined') return;
    try {
      if (!window.crossOriginIsolated && window.sessionStorage.getItem(COI_KEY) === '1') return;
    } catch {
      // Continue restoring when session storage is unavailable.
    }
    restoreAttemptedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    let code = params.get('room') || '';
    if (!code) {
      try { code = window.localStorage.getItem(ACTIVE_ROOM_KEY) || ''; } catch { /* optional */ }
    }
    code = ARENA_CORE.normalizeCode(code);
    if (!ARENA_CORE.isRoomCode(code)) return;
    void (async () => {
      const name = readPlayerName().trim() || 'Learner';
      const connected = await prepareClassicChat('join', code, name);
      setJoinCode(code);
      setLobbyAction('join');
      if (!connected) {
        setLobbyNote('The saved room could not be rejoined. Check that you are signed in and that the room is still open.');
        return;
      }
      const peerId = chatSelfPeerRef.current;
      const host = hostRef.current;
      meRef.current = {
        id: peerId, name, host, bot: false,
        hp: ARENA_CORE.HP_START, eliminated: false,
      };
      setIsHost(host);
      setLobbyNote(`Reconnected to ${code}. Restoring the latest server match state…`);
    })();
  }, [prepareClassicChat]);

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
    try {
      if (chatReady && serverRoomCode) {
        const judged = await postArenaCommand({
          action: 'submit',
          code: current.code,
          challengeId: roundAtJudge.challengeId,
          round: roundAtJudge.round,
          source,
        });
        const passed = Number(judged.passed) || 0;
        const total = Number(judged.total) || current.challenge.tests.length;
        const publicTests = Array.isArray(judged.publicTests) ? judged.publicTests as Array<Record<string, unknown>> : [];
        setJudgeLog(publicTests.map((item, index) => ({
          tone: item.passed === true ? 'ok' as const : 'error' as const,
          text: `${item.passed === true ? '✓' : '✗'} ${String(item.name || `Test ${index + 1}`)}${typeof item.error === 'string' && item.error ? ` · ${item.error}` : ''}${typeof item.output === 'string' && item.output ? `\n${item.output.slice(0, 500)}` : ''}`,
        })));
        if (hostRef.current) {
          try { await postArenaCommand({ action: 'finish', code: current.code, force: false }); }
          catch (error) { setLobbyNote(error instanceof Error ? error.message : 'The server will finish this round after the result stream catches up.'); }
        }
        return {
          success: passed === total,
          output: passed === total
            ? `★ All ${total} tests passed — verified by the server.`
            : `${passed} of ${total} tests passed — verified by the server. You can edit and resubmit.`,
          statusText: `${passed}/${total} tests passed · server judged`,
        };
      }

      const practiceChallenge = localPracticeChallenges.get(current.challenge.id);
      if (!practiceChallenge) {
        return { success: false, output: 'This challenge has no public local test cases. Join a server-judged room to submit it.', statusText: 'server judge required' };
      }
      const challengeTimeLimit = practiceChallenge.timeLimit;
      const selectedTimeLimit = Math.max(1000, options.timeoutMs);
      const timedChallenge = {
        ...practiceChallenge,
        timeLimit: typeof challengeTimeLimit === 'number'
          ? Math.min(challengeTimeLimit, selectedTimeLimit)
          : selectedTimeLimit,
      };
      const results = await judgeChallenge(timedChallenge, source, (result, index, count) => {
        setJudgeLog((previous) => [...previous, describeResult(result, index, count)]);
      });
      const afterJudge = roomRef.current;
      if (!afterJudge || afterJudge.phase !== 'playing'
        || afterJudge.round !== roundAtJudge.round
        || afterJudge.challenge?.id !== roundAtJudge.challengeId) {
        const message = 'The round ended before this submission counted.';
        setJudgeLog((previous) => [...previous, { tone: 'warn', text: message }]);
        return { success: false, output: message, statusText: 'round ended before submission' };
      }
      const total = results.length;
      const passed = results.filter((result) => result.pass).length;
      const allPassed = total > 0 && passed === total;
      const submission: ArenaSubmission = {
        id: me.id, name: me.name, done: allPassed, passed, total,
        chars: ARENA_CORE.countChars(source), timeMs: Math.max(0, Date.now() - (current.startedAt ?? Date.now())),
        hp: me.hp, eliminated: me.eliminated,
      };
      if (hostRef.current) {
        const live = roomRef.current;
        if (!live || live.phase !== 'playing' || live.round !== roundAtJudge.round) {
          const message = 'The round ended before this submission counted.';
          return { success: false, output: message, statusText: 'round ended before submission' };
        }
        const next = applySubmission(live, submission);
        commitRoom(next);
        const decided = decideRound(next, false);
        if (decided) commitRoom(decided);
      } else {
        const optimistic: ArenaRoom = { ...afterJudge, submissions: { ...afterJudge.submissions, [me.id]: submission } };
        roomRef.current = optimistic;
        setRoom(optimistic);
        transportRef.current?.send({ kind: 'submit', submission });
      }
      return {
        success: allPassed,
        output: allPassed ? 'All tests passed — submitted to the local practice room.' : `${passed} of ${total} tests passed — fix and resubmit.`,
        statusText: `${passed}/${total} tests passed · local practice`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { success: false, output: message, statusText: 'judge failed' };
    } finally {
      judgeBusyRef.current = false;
      setJudging(false);
    }
  }, [chatReady, commitRoom, postArenaCommand, serverRoomCode]);

  const persistArenaWorkspace = useCallback((workspace: IDEWorkspace) => {
    const challengeId = roomRef.current?.challenge?.id;
    if (!challengeId) return;
    // Debounced: the old path stringified and wrote the whole workspace to
    // localStorage synchronously on EVERY keystroke.
    if (workspaceSaveTimerRef.current !== null) window.clearTimeout(workspaceSaveTimerRef.current);
    workspaceSaveTimerRef.current = window.setTimeout(() => {
      workspaceSaveTimerRef.current = null;
      try {
        window.localStorage.setItem(`nerdlyy-arena-workspace-${challengeId}`, JSON.stringify(workspace));
        const activeFile = workspace.files.find((file) => file.id === workspace.activeFileId);
        if (activeFile) {
          window.localStorage.setItem(`nerdlyy-arena-draft-${challengeId}`, activeFile.content);
        }
      } catch {
        // Workspace persistence is optional; the current editor session remains usable.
      }
    }, 500);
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

  const nextRound = useCallback(async () => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'roundOver') return;
    const challenge = randomPoolChallenge(current.settings.difficulty, current.settings.topic);
    if (!challenge) {
      setLobbyNote('No arena-compatible challenge is available for the next round.');
      return;
    }
    if (chatReady && serverRoomCode) {
      try { await postArenaCommand({ action: 'start', code: current.code, challengeId: challenge.id }); }
      catch (error) { setLobbyNote(error instanceof Error ? error.message : 'The server could not start the next round.'); }
      return;
    }
    challengeIdRef.current = '';
    const next = beginRound(current, challenge, current.round + 1);
    commitRoom(next);
    scheduleBots(next);
  }, [chatReady, commitRoom, postArenaCommand, scheduleBots, serverRoomCode]);

  const forceEndRound = useCallback(() => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'playing') return;
    if (chatReady && serverRoomCode) {
      void postArenaCommand({ action: 'finish', code: current.code, force: true })
        .catch((error) => setLobbyNote(error instanceof Error ? error.message : 'The server could not finish the round.'));
      return;
    }
    const decided = decideRound(current, true);
    if (decided) commitRoom(decided);
  }, [chatReady, commitRoom, postArenaCommand, serverRoomCode]);

  const rematch = useCallback(async () => {
    const current = roomRef.current;
    if (!hostRef.current || !current || current.phase !== 'matchOver') return;
    const challenge = randomPoolChallenge(current.settings.difficulty, current.settings.topic);
    if (!challenge) {
      setLobbyNote('No arena-compatible challenge is available for a rematch.');
      return;
    }
    if (chatReady && serverRoomCode) {
      try { await postArenaCommand({ action: 'start', code: current.code, challengeId: challenge.id, reset: true }); }
      catch (error) { setLobbyNote(error instanceof Error ? error.message : 'The server could not start the rematch.'); }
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
  }, [chatReady, commitRoom, postArenaCommand, scheduleBots, serverRoomCode]);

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

  useEffect(() => {
    const code = serverRoomCode;
    if (!code || !chatReady) return;
    let active = true;
    let inFlight = false;
    let lastHeartbeat = 0;
    let idlePolls = 0;
    let pollTimer: number | null = null;
    const poll = async () => {
      if (!active || document.visibilityState !== 'visible' || inFlight) return;
      inFlight = true;
      let receivedEvents = false;
      try {
        if (Date.now() - lastHeartbeat >= 15_000) {
          lastHeartbeat = Date.now();
          void postClassicChatEvent('ping', {});
        }
        const params = new URLSearchParams({ code, after: String(chatCursorRef.current) });
        const headers: Record<string, string> = {};
        if (chatBearerRef.current) headers.Authorization = `Bearer ${chatBearerRef.current}`;
        const response = await fetch('/api/arena/classic/events?' + params.toString(), {
          cache: 'no-store', headers,
        });
        const body = await response.json() as {
          events?: ClassicChatEvent[]; cursor?: number; kicked?: boolean; closed?: boolean; left?: boolean; error?: string;
        };
        if (!active) return;
        if (!response.ok) throw new Error(body.error || 'Live chat connection was interrupted.');
        if (body.kicked) throw new Error('You were removed from this Arena room.');
        if (body.closed) throw new Error('This Arena room has been closed.');
        if (Number.isSafeInteger(body.cursor) && Number(body.cursor) >= chatCursorRef.current) {
          chatCursorRef.current = Number(body.cursor);
        }
        const incoming = Array.isArray(body.events) ? body.events.filter((event) => (
          event && Number.isSafeInteger(event.seq) && event.message && typeof event.message === 'object'
        )) : [];
        receivedEvents = incoming.length > 0;
        if (receivedEvents) idlePolls = 0;
        if (incoming.length) {
          const chatIncoming = incoming.filter((event) => event.message.t === 'chat' || event.message.t === 'react');
          if (chatIncoming.length) {
            setChatEvents((previous) => {
              const known = new Set(previous.map((event) => event.seq));
              return [...previous, ...chatIncoming.filter((event) => !known.has(event.seq))].slice(-250);
            });
          }

          for (const event of incoming) {
            const message = event.message;
            const kind = message.t;
            if (kind === 'start') {
              const challengeId = String(message.challengeId || '');
              const challenge = challengeBank.byId[challengeId];
              const settingsValue = message.settings as Partial<ArenaSettings> | undefined;
              const playerValues = Array.isArray(message.players) ? message.players as Array<Record<string, unknown>> : [];
              if (!challenge || !settingsValue) continue;
              const players: Record<string, ArenaPlayer> = {};
              for (const value of playerValues) {
                if (typeof value.id !== 'string') continue;
                players[value.id] = {
                  id: value.id,
                  name: String(value.name || 'Learner').slice(0, 16),
                  host: value.host === true,
                  bot: false,
                  hp: Math.max(0, Math.min(3, Number(value.hp) || 3)),
                  eliminated: value.eliminated === true,
                };
              }
              const hostPlayer = Object.values(players).find((player) => player.host);
              const serverSettings: ArenaSettings = {
                mode: settingsValue.mode || 'race', difficulty: settingsValue.difficulty || challenge.difficulty,
                topic: settingsValue.topic || '', rounds: Number(settingsValue.rounds) || 1,
                timeLimit: Number(settingsValue.timeLimit) || 0, stake: Number(settingsValue.stake) || 0,
                visibility: settingsValue.visibility === 'private' ? 'private' : 'public',
                maxPlayers: Number(settingsValue.maxPlayers) || 4,
              };
              const next: ArenaRoom = {
                code, hostId: hostPlayer?.id || '', settings: serverSettings, challenge,
                round: Number(message.round) || 1, phase: 'playing', players, submissions: {},
                scores: message.scores && typeof message.scores === 'object' ? message.scores as Record<string, number> : {},
                streaks: message.streaks && typeof message.streaks === 'object' ? message.streaks as Record<string, number> : {},
                startedAt: Date.parse(String(message.startedAt || event.createdAt)) || Date.now(),
                deadline: message.deadline ? Date.parse(String(message.deadline)) : null,
                result: null, matchWinners: [], demo: false, botLevel: 'normal',
              };
              roomRef.current = next;
              setRoom(next);
              setSettings(serverSettings);
              hostRef.current = Boolean(hostPlayer && hostPlayer.id === chatSelfPeerRef.current);
              setIsHost(hostRef.current);
              meRef.current = players[chatSelfPeerRef.current] || null;
              clearJoinTimeout();
              setLobbyNote(`Round ${next.round} started. All submissions are independently judged on the server.`);
            } else if (kind === 'hello') {
              const current = roomRef.current;
              const peer = typeof message.from === 'string' ? message.from : '';
              if (!current || !peer || current.players[peer]) continue;
              const player: ArenaPlayer = {
                id: peer, name: String(message.name || 'Learner').slice(0, 16),
                host: message.host === true, bot: false, hp: ARENA_CORE.HP_START, eliminated: false,
              };
              const next = { ...current, players: { ...current.players, [peer]: player } };
              roomRef.current = next; setRoom(next);
            } else if (kind === 'submit') {
              const current = roomRef.current;
              const incomingSubmission = message.submission as ArenaSubmission | undefined;
              if (!current || !incomingSubmission || typeof incomingSubmission.id !== 'string') continue;
              const next = applySubmission(current, incomingSubmission);
              roomRef.current = next; setRoom(next);
              if (hostRef.current) {
                void postArenaCommand({ action: 'finish', code, force: false })
                  .catch((error) => setLobbyNote(error instanceof Error ? error.message : 'The server will retry round finalization.'));
              }
            } else if (kind === 'round-end') {
              const current = roomRef.current;
              if (!current || Number(message.round) !== current.round) continue;
              const rawPlacements = Array.isArray(message.placements) ? message.placements as Array<Record<string, unknown>> : [];
              const placements: ArenaSubmission[] = rawPlacements.map((item) => ({
                id: String(item.id || ''), name: String(item.name || current.players[String(item.id || '')]?.name || 'Learner'),
                done: item.done === true, passed: Number(item.passed) || 0, total: Number(item.total) || current.challenge?.tests.length || 0,
                chars: Number(item.chars) || 0, timeMs: Number(item.timeMs) || 0,
                hp: Math.max(0, Math.min(3, Number(item.hp) || 0)), eliminated: item.eliminated === true,
              })).filter((item) => current.players[item.id]);
              const scores = message.scores && typeof message.scores === 'object' ? message.scores as Record<string, number> : {};
              const streaks = message.streaks && typeof message.streaks === 'object' ? message.streaks as Record<string, number> : {};
              const players = { ...current.players };
              const submissions: Record<string, ArenaSubmission> = {};
              for (const submission of placements) {
                submissions[submission.id] = submission;
                const player = players[submission.id];
                if (player) players[submission.id] = { ...player, hp: submission.hp, eliminated: submission.eliminated };
              }
              const isLast = message.isLast === true;
              const result = {
                round: current.round,
                winnerId: typeof message.winnerId === 'string' ? message.winnerId : null,
                eliminatedId: typeof message.eliminatedId === 'string' ? message.eliminatedId : null,
                placements, scores, streaks, isLast,
              };
              const next: ArenaRoom = {
                ...current, players, submissions, scores, streaks,
                phase: isLast ? 'matchOver' : 'roundOver', deadline: null,
                result, matchWinners: Array.isArray(message.matchWinners) ? message.matchWinners.filter((id): id is string => typeof id === 'string') : [],
              };
              roomRef.current = next; setRoom(next);
              setLobbyNote(isLast ? 'The server finalized the match results.' : 'The server finalized this round.');
            } else if (kind === 'kick' && message.id === chatSelfPeerRef.current) {
              resetRoom('You were removed from this Arena room.');
              break;
            } else if ((kind === 'room-close' || (kind === 'bye' && message.host === true))) {
              resetRoom('The host closed this Arena room.');
              break;
            }
          }
        }
        if (body.closed || body.kicked || body.left) {
          // These flags used to only throw into the poll's catch — the room
          // stayed on screen with the player still on the scoreboard.
          active = false;
          resetRoom(body.kicked
            ? 'You were removed from this Arena room.'
            : body.left ? 'You have left this Arena room.' : 'This Arena room has been closed.');
          return;
        }
      } catch (error) {
        if (active) setChatStatus(error instanceof Error ? error.message : 'Live chat connection was interrupted.');
      } finally {
        inFlight = false;
        // Keep active rooms responsive, but back off idle rooms to avoid
        // continuously polling the database at a fixed 1.5-second rate.
        if (active && document.visibilityState === 'visible') {
          const delay = receivedEvents ? 1_500 : Math.min(6_000, 1_500 * (2 ** Math.min(idlePolls, 2)));
          if (!receivedEvents) idlePolls += 1;
          pollTimer = window.setTimeout(() => { void poll(); }, delay);
        }
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (pollTimer) window.clearTimeout(pollTimer);
      pollTimer = null;
      void poll();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    void poll();
    return () => {
      active = false;
      if (pollTimer) window.clearTimeout(pollTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [chatReady, clearJoinTimeout, postArenaCommand, postClassicChatEvent, resetRoom, serverRoomCode]);

  useEffect(() => {
    const container = chatMessagesRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [chatEvents.length]);

  const localPlayerId = chatSelfPeerId || selfId;
  const roomPhase = room?.phase;
  const roomDeadline = room?.deadline ?? null;
  const chatMessages = useMemo(() => chatEvents.filter((event) => event.message.t === 'chat'), [chatEvents]);
  const chatReactionState = useMemo(() => {
    const latest = new Map<string, boolean>();
    for (const event of chatEvents) {
      const message = event.message;
      if (message.t !== 'react' || typeof message.mid !== 'string' || typeof message.from !== 'string'
        || typeof message.emote !== 'string') continue;
      latest.set(`${message.mid}:${message.from}:${message.emote}`, message.on === true);
    }
    const counts = new Map<string, { count: number; mine: boolean }>();
    for (const [key, on] of latest) {
      if (!on) continue;
      const [mid, peer, emote] = key.split(':');
      const countKey = `${mid}:${emote}`;
      const current = counts.get(countKey) ?? { count: 0, mine: false };
      counts.set(countKey, { count: current.count + 1, mine: current.mine || peer === chatSelfPeerId });
    }
    return counts;
  }, [chatEvents, chatSelfPeerId]);

  useEffect(() => {
    if (roomPhase !== 'playing') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [roomPhase]);

  useEffect(() => {
    if (!isHost || roomPhase !== 'playing' || !roomDeadline) return;
    let lastFinishAttemptAt = 0;
    const timer = window.setInterval(() => {
      const current = roomRef.current;
      if (!current || current.phase !== 'playing' || !current.deadline) return;
      if (Date.now() >= current.deadline) {
        if (chatReady && serverRoomCode) {
          // Rate-limited retry: the old interval fired postArenaCommand('finish')
          // every 500 ms until a round-end poll finally landed.
          if (Date.now() - lastFinishAttemptAt < 5_000) return;
          lastFinishAttemptAt = Date.now();
          void postArenaCommand({ action: 'finish', code: current.code, force: false })
            .catch((error) => setLobbyNote(error instanceof Error ? error.message : 'The server could not finalize the timed round.'));
        } else {
          const decided = decideRound(current, true);
          if (decided) commitRoom(decided);
        }
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [chatReady, commitRoom, isHost, postArenaCommand, roomDeadline, roomPhase, serverRoomCode]);

  // Broadcast host departure on tab close: guests otherwise sat in the room
  // forever waiting for a host that is gone.
  useEffect(() => {
    if (!isHost) return;
    const onUnload = () => {
      try { transportRef.current?.send({ kind: 'bye', playerId: selfId }); } catch { /* Channel may be gone. */ }
    };
    window.addEventListener('pagehide', onUnload);
    return () => window.removeEventListener('pagehide', onUnload);
  }, [isHost, selfId]);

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
  // Unknown server modes used to make MODES[currentMode] undefined and blank
  // the whole page on the next `.tagline` access.
  const modeInfo = ARENA_CORE.MODES[currentMode] ?? Object.values(ARENA_CORE.MODES)[0]!;
  // Memoized per challenge: the inline call used to re-read and JSON-parse the
  // workspace from localStorage on every one-second clock tick.
  const challengeId = room?.challenge?.id;
  const challengeStarter = room?.challenge?.starter;
  const challengeWorkspace = useMemo(
    () => (challengeId ? loadArenaWorkspace(challengeId, challengeStarter || '') : undefined),
    [challengeId, challengeStarter],
  );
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
                Compete in live coding challenges across four modes: Speed Race, Code Golf, HP Battle, and Battle Royale. Code is automatically evaluated, with ranked multiplayer and unranked bot practice available.
              </p>
            </div>
          </div>

          {!room && (
            <div className={styles.lobbyTabs} role="group" aria-label="Choose a room action">
              <button
                type="button"
                className={lobbyAction === 'join' ? styles.lobbyTabActive : styles.lobbyTab}
                aria-pressed={lobbyAction === 'join'}
                onClick={() => setLobbyAction((prev) => (prev === 'join' ? 'create' : 'join'))}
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

          {room && (
            <section className={`${styles.panel} ${styles.hostBar}`} aria-label="Room host and scoreboard">
              <div className={styles.hostBarTopline}>
                <div className={styles.hostIdentity}>
                  <div className={styles.hostIdentityHead}>
                    <span className={styles.modeTag}>{isHost ? 'HOST' : 'GUEST'}</span>
                    <strong className={styles.hostCode}>{room.code}</strong>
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
                </div>

                <div className={styles.hostScoreboard}>
                  <h3 className={styles.hostScoreboardTitle}>Scoreboard</h3>
                  <ul className={styles.hostScoreList}>
                    {players.map((player) => {
                      const submission = room.submissions[player.id];
                      const score = room.scores[player.id] || 0;
                      const isMe = player.id === (chatReady ? chatSelfPeerId : selfId);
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
                </div>

                <div className={styles.hostActions}>
                  <Button variant="secondary" icon={<LogOut aria-hidden="true" />} onClick={leaveRoom}>
                    Leave room
                  </Button>
                  <ButtonLink to="/ide" variant="ghost" icon={<Send aria-hidden="true" />}>
                    Open IDE
                  </ButtonLink>
                </div>
              </div>

              <p className={styles.roomNotice} aria-live="polite">{lobbyNote}</p>
              <p className={styles.modeDesc} aria-live="polite">{transportNote}</p>
            </section>
          )}

          <div className={`${styles.matchLayout} ${room ? styles.matchLayoutLive : styles.matchLayoutLobby} ${roomMotion === 'creating' ? styles.roomCreating : ''} ${roomMotion === 'created' ? styles.roomCreated : ''}`} aria-busy={roomMotion === 'creating'}>
            <section className={styles.panel} aria-label={room ? 'Arena challenge editor' : 'Arena lobby'}>
              {!room && (
                <>
                  {lobbyAction === 'create' ? (
                    <>
                      <div className={styles.createIntro}>
                        <h2 className={styles.panelTitle}>Set up your match</h2>
                        <p className={styles.modeDesc}>Choose a mode, difficulty and topic. The defaults are ready to play.</p>
                      </div>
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
                        {[1, 3, 5].map((rounds) => (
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
                        {[2, 3, 4, 6, 8].map((size) => (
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
                    <Button icon={<Users aria-hidden="true" />} disabled={roomMotion === 'creating'} onClick={() => startRoom(false)}>
                      {roomMotion === 'creating' ? 'Creating room…' : 'Create a room'}
                    </Button>
                    <Button variant="secondary" icon={<Cpu aria-hidden="true" />} disabled={roomMotion === 'creating'} onClick={() => startRoom(true)}>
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
                      <div className={styles.joinBackRow}>
                        <Button variant="ghost" onClick={() => setLobbyAction('create')}>
                          Back to match setup
                        </Button>
                      </div>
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
                    {chatReady && <p className={styles.judgePrivacyNote}>Live submissions are sent to Judge0 Community Edition for sandboxed Python execution. Never paste passwords, API keys, or private source code.</p>}
                    {room.challenge?.hint && (
                      <p className={styles.challengeHint}><strong>Hint:</strong> {room.challenge.hint}</p>
                    )}
                  </div>

                  <div className={styles.arenaShell}>
                    {room.challenge && (
                      <NerdlyyIDE
                        singleFileMode
                        arenaMode
                        key={`${room.challenge.id}:${editorRevision}`}
                        sourceKey={`arena:${room.challenge.id}:${editorRevision}`}
                        initialWorkspace={challengeWorkspace}
                        workspaceLabel={`Arena · ${room.challenge.title}`}
                        runLabel="Run"
                        submitLabel={judging ? 'Judging…' : 'Submit solution'}
                        onWorkspaceChange={persistArenaWorkspace}
                        onSubmitCode={judge}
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
                    <div key={room.result.round} className={`${styles.resultCard} ${room.result.winnerId === localPlayerId || room.matchWinners.includes(localPlayerId) ? styles.resultWin : room.result.winnerId || room.result.eliminatedId === localPlayerId ? styles.resultLoss : styles.resultDraw}`}>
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
                        <>
                        <p className={styles.xpPreviewNote}>XP preview only — Arena does not currently credit or debit account balances.</p>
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
                        </>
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

            {!room && (
              <aside className={styles.panel} aria-label="How a room works">
                <img className={styles.groupProjectIllustration} src={arenaFeatureAssets.groupProject} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                <h2 className={styles.panelTitle}>How a room works</h2>
                <ul className={styles.howList}>
                  <li><Swords size={15} aria-hidden="true" /> Everyone receives the same sanitised challenge and tests.</li>
                  <li><Check size={15} aria-hidden="true" /> Live match submissions are graded automatically in a secure sandbox.</li>
                  <li><Trophy size={15} aria-hidden="true" /> The database validates submissions and derives the official round result.</li>
                  <li><Users size={15} aria-hidden="true" /> Signed-in players join across devices; local bot practice is unranked.</li>
                </ul>
                <p className={styles.modeDesc}>
                  Arena rooms use 6-character codes (like {ARENA_CORE.CODE_ALPHABET.slice(0, 6)}). Sign in to compete in ranked multiplayer and track your rating, or practice locally against bots without an account.
                </p>
                <div className={styles.sidebarUtility}>
                  <ButtonLink to="/ide" variant="ghost" icon={<Swords aria-hidden="true" />}>
                    Open Python IDE
                  </ButtonLink>
                </div>
              </aside>
            )}

            {/* Conversation rail appears only once the player is inside a room. */}
            {room && (
              <section className={styles.chatPanel} aria-label="Live room chat">
                    <header className={styles.chatHeader}>
                      <div className={styles.chatHeadingGroup}>
                        <span className={styles.chatHeadingIcon}><MessageCircle size={19} aria-hidden="true" /></span>
                        <div className={styles.chatHeadingCopy}>
                          <h3>Room conversation</h3>
                          <p>Talk strategy, share a win, help your teammates.</p>
                        </div>
                      </div>
                      <div className={styles.chatHeaderRight}>
                        <div className={styles.chatPresenceCount} aria-label={`${players.length} players in this room`}>
                          <Users size={13} aria-hidden="true" />
                          <span>{players.length} {players.length === 1 ? 'player' : 'players'}</span>
                        </div>
                        <span className={chatReady ? styles.chatOnline : styles.chatOffline}><i />{chatReady ? 'CONNECTED' : chatAuthChecking ? 'CONNECTING' : 'OFFLINE'}</span>
                      </div>
                    </header>

                    {!chatReady && !chatAuthChecking && (
                      <div className={styles.chatGate}>
                        <span className={styles.chatGateIcon}><MessageCircle size={18} /></span>
                        <div><strong>Bring your room together.</strong><p>{chatStatus}</p></div>
                        {(chatStatus.includes('session could not be restored') || chatStatus.toLowerCase().includes('sign in')) && <a href="/signin?next=%2Farena">Sign in <span aria-hidden="true">↗</span></a>}
                      </div>
                    )}

                    {chatReady && (
                      <>
                        <div className={styles.chatConversation}>
                          <div className={styles.chatMessages} ref={chatMessagesRef} role="log" aria-live="polite" aria-relevant="additions text">
                            {chatMessages.length === 0 && (
                              <div className={styles.chatEmptyState}>
                                <span className={styles.chatEmptyIcon}><MessageCircle size={22} /></span>
                                <strong>Your room, your conversation.</strong>
                                <p>Break the ice. Cheer someone on. Share that little “aha!” moment.</p>
                                <span className={styles.chatPrompt}>Try saying hello</span>
                              </div>
                            )}
                            {chatMessages.slice(-60).map((event) => {
                              const msg = event.message;
                              const mid = typeof msg.mid === 'string' ? msg.mid : String(event.seq);
                              const own = msg.from === chatSelfPeerId;
                              const sender = own ? 'You' : String(msg.name || 'Learner').slice(0, 16);
                              const activeReactions = [...chatReactionState.entries()].filter(([key]) => key.startsWith(`${mid}:`));
                              return (
                                <article key={event.seq} className={`${styles.chatMessage} ${own ? styles.chatMessageOwn : ''}`}>
                                  <span className={styles.chatAvatar} aria-hidden="true">{sender.trim().slice(0, 1).toUpperCase() || 'L'}</span>
                                  <div className={styles.chatMessageBody}>
                                    <div className={styles.chatMessageMeta}>
                                      <strong>{sender}</strong>
                                      {msg.host === true && <span className={styles.chatHostTag}><Crown size={10} /> HOST</span>}
                                      {own && <span className={styles.chatYouTag}>YOU</span>}
                                      <time dateTime={event.createdAt}>{whenChat(event.createdAt)}</time>
                                    </div>
                                    <div className={styles.chatBubble}><p>{String(msg.text || '').slice(0, 200)}</p></div>
                                    <div className={styles.chatMessageTools}>
                                      {activeReactions.length > 0 && (
                                        <div className={styles.chatReactions}>
                                          {activeReactions.map(([key, reaction]) => {
                                            const emote = key.slice(mid.length + 1);
                                            return <button key={key} type="button" className={reaction.mine ? styles.chatReactionActive : styles.chatReaction} onClick={() => void toggleChatReaction(event, emote)} aria-label={`Remove or add ${emote} reaction`} aria-pressed={reaction.mine}>
                                              {emote}<small>{reaction.count}</small>
                                            </button>;
                                          })}
                                        </div>
                                      )}
                                      <div className={styles.chatQuickReactions} aria-label="Quick reactions">
                                        {CHAT_REACTIONS.map((emote) => {
                                          const reaction = chatReactionState.get(`${mid}:${emote}`);
                                          return <button key={emote} type="button" className={reaction?.mine ? styles.chatReactionActive : styles.chatQuickReaction} onClick={() => void toggleChatReaction(event, emote)} aria-label={`React ${emote}`} aria-pressed={reaction?.mine === true}>{emote}</button>;
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </div>
                        <form className={styles.chatComposer} onSubmit={sendChatMessage}>
                          <div className={styles.chatComposerTools}>
                            <span className={styles.chatComposerLabel}>MESSAGE YOUR ROOM</span>
                            <span className={styles.chatCounter}>{chatInput.length}/200</span>
                          </div>
                          <div className={styles.chatInputRow}>
                            <input value={chatInput} onChange={(event) => setChatInput(event.target.value.slice(0, 200))} placeholder="Write something good…" maxLength={200} aria-label="Chat message" />
                            <button type="button" className={styles.emojiToggle} onClick={() => setEmojiPickerOpen((open) => !open)} aria-label="Choose emoji" aria-expanded={emojiPickerOpen}><Smile size={19} /></button>
                            <button type="submit" className={styles.chatSend} disabled={!chatInput.trim()} aria-label="Send chat message"><Send size={17} /><span>Send</span></button>
                          </div>
                          {emojiPickerOpen && <div className={styles.emojiPicker} aria-label="Emoji picker">
                            {CHAT_EMOJIS.map((emoji) => <button type="button" key={emoji} onClick={() => { setChatInput((current) => (current + emoji).slice(0, 200)); setEmojiPickerOpen(false); }}>{emoji}</button>)}
                          </div>}
                          <span className={styles.chatComposerHint}>Press Enter to send <span>·</span> Keep it kind, keep it clever.</span>
                        </form>
                      </>
                    )}
                    <p className={styles.chatStatusText} aria-live="polite">{chatStatus}</p>
                  </section>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
