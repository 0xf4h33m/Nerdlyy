'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Code2, Play, RotateCcw, Trophy, Users } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';
import {
  ARENA_MODES,
  type ArenaModeId,
} from '../arenaRules';
import { arenaFeatureAssets } from '../../../assets/generated/feature-assets/arenaAssets.generated';
import styles from './LiveArena.module.css';

const ROUND_PROMPT = {
  title: 'Double and Echo',
  brief: 'Read an integer n from stdin and print n * 2.',
  starter: 'n = int(input().strip())\nprint(n * 2)\n',
};

interface ArenaRoom {
  id: string;
  room_code: string;
  created_by: string;
  mode: ArenaModeId;
  status: 'waiting' | 'active' | 'completed';
  max_players: number;
  round_number: number;
  created_at: string;
  started_at: string | null;
}

interface ArenaRoomSummary extends ArenaRoom {
  started_at: string | null;
}

interface ArenaMember {
  user_id: string;
  display_name: string;
  state: 'active' | 'left' | 'eliminated';
  joined_at: string;
}

interface ArenaSubmissionState {
  id: string;
  user_id: string;
  round_number: number;
  judge_status: 'pending' | 'accepted' | 'rejected' | 'failed';
  submitted_at: string;
}

interface ArenaRoomState {
  room: ArenaRoom;
  isOwner: boolean;
  members: ArenaMember[];
  submissions: ArenaSubmissionState[];
}

interface ApiError {
  error?: string;
}

export function LiveArena() {
  const [mode, setMode] = useState<ArenaModeId>('race');
  const [code, setCode] = useState<string>(ROUND_PROMPT.starter);
  const [roomCode, setRoomCode] = useState('');
  const [rooms, setRooms] = useState<ArenaRoomSummary[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<ArenaRoomState | null>(null);
  const [roomBusy, setRoomBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [roomMessage, setRoomMessage] = useState('Checking your Arena rooms…');
  const [statusNote, setStatusNote] = useState('Create a room or join one with an 8-character code.');
  const [realtimeMessage, setRealtimeMessage] = useState('Live updates are not connected yet.');

  const memberNames = useMemo(
    () => new Map((roomState?.members ?? []).map((member) => [member.user_id, member.display_name])),
    [roomState?.members],
  );

  const refreshRoom = useCallback(async (roomId: string) => {
    const response = await fetch('/api/arena/rooms/' + encodeURIComponent(roomId), {
      cache: 'no-store',
    });
    const body = await response.json() as ArenaRoomState & ApiError;
    if (!response.ok) throw new Error(body.error || 'Arena room details could not be loaded.');
    setRoomState(body);
    setMode(body.room.mode);
  }, []);

  const loadRooms = useCallback(async () => {
    try {
      const response = await fetch('/api/arena/rooms', { cache: 'no-store' });
      const body = await response.json() as { rooms?: ArenaRoomSummary[] } & ApiError;
      if (response.status === 401) {
        setRoomMessage('Sign in to create or join shared Arena rooms.');
        return;
      }
      if (!response.ok) throw new Error(body.error || 'Arena rooms are unavailable.');
      const availableRooms = body.rooms ?? [];
      setRooms(availableRooms);
      setActiveRoomId((current) => current && availableRooms.some((room) => room.id === current)
        ? current
        : availableRooms[0]?.id ?? null);
      setRoomMessage(availableRooms.length > 0
        ? 'Your Arena rooms are ready.'
        : 'No shared room yet. Create one or join with a room code.');
    } catch (error) {
      setRoomMessage(error instanceof Error ? error.message : 'Arena rooms could not be loaded.');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void fetch('/api/arena/rooms', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json() as { rooms?: ArenaRoomSummary[] } & ApiError;
        if (response.status === 401) {
          if (mounted) setRoomMessage('Sign in to create or join shared Arena rooms.');
          return;
        }
        if (!response.ok) throw new Error(body.error || 'Arena rooms are unavailable.');
        if (!mounted) return;
        const availableRooms = body.rooms ?? [];
        setRooms(availableRooms);
        setActiveRoomId(availableRooms[0]?.id ?? null);
        setRoomMessage(availableRooms.length > 0
          ? 'Your Arena rooms are ready.'
          : 'No shared room yet. Create one or join with a room code.');
      })
      .catch((error: unknown) => {
        if (mounted) setRoomMessage(error instanceof Error ? error.message : 'Arena rooms could not be loaded.');
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!activeRoomId) return;

    let mounted = true;
    let removeChannel: (() => void) | undefined;

    const refresh = () => {
      void refreshRoom(activeRoomId).catch((error: unknown) => {
        if (mounted) {
          setRealtimeMessage(error instanceof Error ? error.message : 'Room refresh failed.');
        }
      });
    };

    refresh();

    try {
      const supabase = createSupabaseBrowserClient();
      const channel = supabase
        .channel('nerdlyy-arena-room-' + activeRoomId)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'nerdlyy_arena_rooms',
          filter: 'id=eq.' + activeRoomId,
        }, refresh)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'nerdlyy_arena_members',
          filter: 'room_id=eq.' + activeRoomId,
        }, refresh)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'nerdlyy_arena_submissions',
          filter: 'room_id=eq.' + activeRoomId,
        }, refresh)
        .subscribe((status) => {
          if (!mounted) return;
          if (status === 'SUBSCRIBED') setRealtimeMessage('Live room updates connected.');
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            setRealtimeMessage('Live updates are unavailable; room details will still refresh on actions.');
          }
        });

      removeChannel = () => { void supabase.removeChannel(channel); };
    } catch {
      // The static fallback message remains visible when Supabase is not configured.
    }

    return () => {
      mounted = false;
      removeChannel?.();
    };
  }, [activeRoomId, refreshRoom]);

  const handleCreateRoom = async () => {
    if (roomBusy) return;
    setRoomBusy(true);
    try {
      const response = await fetch('/api/arena/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', mode, maxPlayers: 4 }),
      });
      const body = await response.json() as { room?: { id: string; room_code: string } } & ApiError;
      if (!response.ok || !body.room) throw new Error(body.error || 'Room creation failed.');
      setRoomCode(body.room.room_code);
      setActiveRoomId(body.room.id);
      setRoomMessage('Room created. Share its code so another learner can join.');
      setStatusNote('Waiting for another player. The room owner can start once two players are present.');
      await loadRooms();
      await refreshRoom(body.room.id);
    } catch (error) {
      setRoomMessage(error instanceof Error ? error.message : 'Room creation failed.');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    if (roomBusy) return;
    setRoomBusy(true);
    try {
      const response = await fetch('/api/arena/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', roomCode }),
      });
      const body = await response.json() as { room?: { id: string } } & ApiError;
      if (!response.ok || !body.room) throw new Error(body.error || 'Could not join that room.');
      setActiveRoomId(body.room.id);
      setRoomMessage('Joined the shared Arena room.');
      setStatusNote('You are in the room. Wait for its owner to start the match.');
      await loadRooms();
      await refreshRoom(body.room.id);
    } catch (error) {
      setRoomMessage(error instanceof Error ? error.message : 'Could not join that room.');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleStartRoom = async () => {
    if (!roomState || roomBusy) return;
    setRoomBusy(true);
    try {
      const response = await fetch('/api/arena/rooms/' + encodeURIComponent(roomState.room.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      const body = await response.json() as ApiError & { started?: boolean };
      if (!response.ok) throw new Error(body.error || 'The match could not be started.');
      await refreshRoom(roomState.room.id);
      setStatusNote('Match started. Submit your Python solution to the room.');
    } catch (error) {
      setRoomMessage(error instanceof Error ? error.message : 'The match could not be started.');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!roomState || roomState.room.status !== 'active' || submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch('/api/arena/rooms/' + encodeURIComponent(roomState.room.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit', sourceCode: code }),
      });
      const body = await response.json() as ApiError & { message?: string };
      if (!response.ok) throw new Error(body.error || 'Submission failed.');
      setStatusNote(body.message || 'Submission stored and waiting for a judge.');
      await refreshRoom(roomState.room.id);
    } catch (error) {
      setStatusNote(error instanceof Error ? error.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetCode = () => {
    setCode(ROUND_PROMPT.starter);
    setStatusNote('Starter code restored.');
  };

  const currentMode = roomState?.room.mode ?? mode;
  const activeMembers = (roomState?.members ?? []).filter((member) => member.state === 'active');
  const canStart = Boolean(
    roomState?.isOwner && roomState.room.status === 'waiting' && activeMembers.length >= 2,
  );

  return (
    <div className={styles.arenaPage}>
      <section className={styles.heroBand}>
        <img className={styles.surfaceArt} src={arenaFeatureAssets.dualToneSurface} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.heroRow}>
            <div>
              <p className={styles.kicker}>Live Arena</p>
              <h1 className={styles.title}>Competitive Python rounds.</h1>
              <p className={styles.intro}>
                Create a shared room, invite other learners, and submit code to the same round.
                Room membership and updates are shared through Supabase; scores stay disabled
                until the isolated judge service is connected.
              </p>
            </div>
            <ButtonLink to="/studio" variant="secondary" icon={<Code2 aria-hidden="true" />}>
              Open Code Studio
            </ButtonLink>
          </div>

          <div className={styles.modeGrid} role="tablist" aria-label="Arena match modes">
            {(Object.keys(ARENA_MODES) as ArenaModeId[]).map((modeKey) => {
              const cfg = ARENA_MODES[modeKey];
              const active = currentMode === modeKey;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={styles.modeCard + (active ? ' ' + styles.modeCardActive : '')}
                  onClick={() => setMode(cfg.id)}
                  disabled={Boolean(roomState)}
                  title={roomState ? 'The room mode is fixed after creation.' : undefined}
                >
                  <span className={styles.modeTag}>{cfg.code}</span>
                  <h2 className={styles.modeTitle}>{cfg.label}</h2>
                  <p className={styles.modeDesc}>{cfg.tagline}</p>
                </button>
              );
            })}
          </div>

          <div className={styles.matchLayout}>
            <section className={styles.panel} aria-label="Round challenge editor">
              <h2 className={styles.panelTitle}>
                {ROUND_PROMPT.title} · {ARENA_MODES[currentMode].label}
              </h2>
              <p className={styles.modeDesc}>{ROUND_PROMPT.brief}</p>
              <textarea
                className={styles.codeInput}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                spellCheck={false}
                aria-label="Arena Python code editor"
              />
              <div className={styles.actionRow}>
                <Button
                  icon={<Play aria-hidden="true" />}
                  onClick={() => void handleSubmitSolution()}
                  disabled={submitting || roomState?.room.status !== 'active'}
                >
                  {submitting ? 'Submitting…' : 'Submit to room'}
                </Button>
                <Button
                  variant="secondary"
                  icon={<RotateCcw aria-hidden="true" />}
                  onClick={handleResetCode}
                >
                  Reset code
                </Button>
              </div>
              <p className={styles.roomNotice} aria-live="polite">{statusNote}</p>
              <p className={styles.modeDesc}>
                This editor does not execute or rank code locally. The submission is stored as
                pending and cannot change standings until a trusted judge is deployed.
              </p>
            </section>

            <aside className={styles.panel} aria-label="Shared Arena room">
              <h2 className={styles.panelTitle}>
                <Users size={18} style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} aria-hidden="true" />
                Shared Room
              </h2>
              {!roomState && (
                <>
                  <img className={styles.groupProjectIllustration} src={arenaFeatureAssets.groupProject} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                  <p className={styles.modeDesc}>Create a room for the selected mode, or join a waiting room with its 12-character code.</p>
                  <div className={styles.roomActionGrid}>
                    <Button onClick={() => void handleCreateRoom()} disabled={roomBusy}>
                      {roomBusy ? 'Working…' : 'Create room'}
                    </Button>
                  </div>
                  <label className={styles.roomLabel} htmlFor="arena-room-code">Room code</label>
                  <input
                    id="arena-room-code"
                    className={styles.roomCodeInput}
                    value={roomCode}
                    onChange={(event) => setRoomCode(event.target.value.toUpperCase().slice(0, 12))}
                    placeholder="A1B2C3D4E5F6"
                    autoComplete="off"
                    maxLength={12}
                  />
                  <div className={styles.roomActionGrid}>
                    <Button variant="secondary" onClick={() => void handleJoinRoom()} disabled={roomBusy || roomCode.length !== 12}>
                      Join room
                    </Button>
                  </div>
                </>
              )}

              {roomState && (
                <>
                  <div className={styles.roomHeader}>
                    <span className={styles.modeTag}>{roomState.room.status.toUpperCase()}</span>
                    <strong>{roomState.room.room_code}</strong>
                  </div>
                  <p className={styles.modeDesc}>
                    Share this code with another learner. Mode: {ARENA_MODES[roomState.room.mode].label}.
                  </p>
                  <p className={styles.roomNotice}>
                    {activeMembers.length} / {roomState.room.max_players} players · Round {roomState.room.round_number}
                  </p>
                  <div className={styles.roomActionGrid}>
                    {roomState.room.status === 'waiting' && roomState.isOwner && (
                      <Button onClick={() => void handleStartRoom()} disabled={!canStart || roomBusy}>
                        {roomBusy ? 'Starting…' : 'Start match'}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setRoomState(null);
                        setActiveRoomId(null);
                        setRoomMessage('Choose another room or create a new one.');
                      }}
                    >
                      Close view
                    </Button>
                  </div>
                  <h3 className={styles.roomSubheading}>Players</h3>
                  <ul className={styles.standingsList}>
                    {roomState.members.map((member) => (
                      <li className={styles.playerRow} key={member.user_id}>
                        <span>
                          <strong>{member.display_name}</strong>
                          {member.user_id === roomState.room.created_by ? ' · Host' : ''}
                        </span>
                        <span>{member.state}</span>
                      </li>
                    ))}
                  </ul>
                  <h3 className={styles.roomSubheading}>
                    <Trophy size={15} style={{ verticalAlign: 'text-bottom', marginRight: '0.3rem' }} aria-hidden="true" />
                    Submissions
                  </h3>
                  {roomState.submissions.length === 0 ? (
                    <p className={styles.modeDesc}>No submissions yet.</p>
                  ) : (
                    <ul className={styles.standingsList}>
                      {roomState.submissions.map((submission) => (
                        <li className={styles.playerRow} key={submission.id}>
                          <span>{memberNames.get(submission.user_id) ?? 'Player'}</span>
                          <span>{submission.judge_status === 'pending' ? 'Waiting for judge' : submission.judge_status}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              <p className={styles.roomNotice} aria-live="polite">{roomMessage}</p>
              <p className={styles.modeDesc} aria-live="polite">{realtimeMessage}</p>
              {rooms.length > 1 && (
                <label className={styles.roomLabel} htmlFor="arena-existing-room">Your rooms</label>
              )}
              {rooms.length > 1 && (
                <select
                  id="arena-existing-room"
                  className={styles.roomCodeInput}
                  value={activeRoomId ?? ''}
                  onChange={(event) => setActiveRoomId(event.target.value)}
                >
                  {rooms.map((item) => (
                    <option key={item.id} value={item.id}>{item.room_code} · {item.status}</option>
                  ))}
                </select>
              )}
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
