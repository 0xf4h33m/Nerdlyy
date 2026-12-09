import { describe, expect, it } from 'vitest';
import { ARENA_CORE, createHostRoom, mergeSnapshot, snapshotRoom } from './arenaMatch';
import type { Challenge } from '../engines/types';

const challenge: Challenge = {
  id: 'safe-room-test', title: 'Safe room test', difficulty: 'easy', brief: 'Add two numbers.',
  tests: [{ name: 'visible', stdin: '1 2', expect: '3' }, { name: 'hidden', stdin: '4 5', expect: '9', hidden: true }],
  solution: 'print(999)', probe: 'private probe',
};

function validSnapshot() {
  const room = createHostRoom({
    code: ARENA_CORE.makeRoomCode(() => 0.17), hostId: 'host-123', hostName: 'Host',
    settings: { mode: 'race', difficulty: 'easy', topic: 'maths', rounds: 3, timeLimit: 5, stake: 0, visibility: 'private', maxPlayers: 4 },
    challenge, botCount: 0, botLevel: 'medium', demo: false, now: 100,
  });
  return snapshotRoom(room);
}

describe('Arena snapshot validation', () => {
  it('strips solutions, challenge probes, and hidden tests on merge', () => {
    const merged = mergeSnapshot(validSnapshot());
    expect(merged.challenge?.solution).toBeUndefined();
    expect(merged.challenge?.probe).toBeNull();
    expect(merged.challenge?.tests).toHaveLength(1);
    expect(merged.challenge?.tests[0]?.expect).toBe('3');
  });

  it('rejects a snapshot that claims an unknown host', () => {
    const snapshot = validSnapshot();
    expect(() => mergeSnapshot({ ...snapshot, hostId: 'not-in-players' })).toThrow(/malformed|players/u);
  });

  it('rejects player records whose id does not match their map key', () => {
    const snapshot = validSnapshot();
    const players = { ...snapshot.players, 'host-123': { ...snapshot.players['host-123']!, id: 'spoofed' } };
    expect(() => mergeSnapshot({ ...snapshot, players })).toThrow(/players/u);
  });

  it('rejects non-finite round timers and unsafe player statistics', () => {
    const snapshot = validSnapshot();
    expect(() => mergeSnapshot({ ...snapshot, deadline: Number.NaN })).toThrow(/malformed/u);
    expect(() => mergeSnapshot({ ...snapshot, scores: { 'host-123': Number.POSITIVE_INFINITY } })).toThrow(/statistics/u);
  });

  it('accepts historical results after a guest leaves the active player map', () => {
    const room = createHostRoom({
      code: ARENA_CORE.makeRoomCode(() => 0.27), hostId: 'host-123', hostName: 'Host',
      settings: { mode: 'race', difficulty: 'easy', topic: 'maths', rounds: 3, timeLimit: 5, stake: 0, visibility: 'private', maxPlayers: 4 },
      challenge, botCount: 1, botLevel: 'medium', demo: false, now: 100,
    });
    const original = snapshotRoom(room);
    const guest = original.players['bot-1']!;
    const snapshot = {
      ...original,
      players: { 'host-123': original.players['host-123']! },
      scores: { 'bot-1': 12 },
      streaks: { 'bot-1': 2 },
      matchWinners: ['bot-1'],
      submissions: {
        'bot-1': { id: guest.id, name: guest.name, done: true, passed: 1, total: 1, chars: 12, timeMs: 500, hp: guest.hp, eliminated: false },
      },
    };
    const merged = mergeSnapshot(snapshot);
    expect(merged.players['bot-1']).toBeUndefined();
    expect(merged.submissions['bot-1']?.passed).toBe(1);
    expect(merged.matchWinners).toContain('bot-1');
  });
});
