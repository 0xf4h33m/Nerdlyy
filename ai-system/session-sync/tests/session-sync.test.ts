import { describe, expect, it, vi } from 'vitest';
import { SessionCoordinator, SessionSyncError, replaySessionEvents, type SessionEvent, type SessionTurnPlan } from '../src/index.js';

function plan(turnId: string, actions: SessionTurnPlan['actions']): SessionTurnPlan {
  return { version: '1', turnId, requestId: `request-${turnId}`, actions };
}

function action(id: string, capability: 'text' | 'voice' | 'visual' | 'board' | 'teacher' | 'room', command = 'present', failurePolicy: 'continue' | 'stop-turn' = 'continue') {
  return { version: '1' as const, id, capability, command, payload: { value: id }, failurePolicy };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}

describe('SessionCoordinator', () => {
  it('sequences action events and deterministically replays the session log', async () => {
    const events: SessionEvent[] = [];
    const order: string[] = [];
    const coordinator = new SessionCoordinator({
      sessionId: 'session-1', now: () => 42,
      participants: {
        text: { execute: (command, context) => { order.push(command.id); context.emit({ type: 'text.delta', payload: { text: 'hello' } }); return { accepted: true }; } },
        board: { execute: (command) => { order.push(command.id); } },
      },
    });
    coordinator.subscribe((event) => events.push(event));
    const result = await coordinator.submit(plan('turn-1', [action('write', 'text'), action('display', 'board')]));
    expect(result.status).toBe('completed');
    expect(order).toEqual(['write', 'display']);
    expect(events.map((event) => event.sequence)).toEqual(events.map((_, index) => index));
    expect(events.map((event) => event.type)).toEqual([
      'turn.queued', 'turn.started', 'action.started', 'participant.event', 'action.completed',
      'action.started', 'action.completed', 'turn.completed',
    ]);
    expect(replaySessionEvents(events)).toEqual({
      version: '1', sessionId: 'session-1', lastSequence: 7, closed: false,
      turns: [{ turnId: 'turn-1', status: 'completed', actions: ['write', 'display'] }],
    });
  });

  it('applies continue and stop-turn policies and records missing capabilities', async () => {
    const events: SessionEvent[] = [];
    const coordinator = new SessionCoordinator({ sessionId: 'session-2', participants: { text: { execute: () => { throw new Error('provider detail'); } } } });
    coordinator.subscribe((event) => events.push(event));
    const partial = await coordinator.submit(plan('turn-a', [action('failed', 'text'), action('missing', 'voice')]));
    expect(partial.status).toBe('partial');
    expect(partial.actions.map((item) => item.status)).toEqual(['failed', 'failed']);
    const stopped = await coordinator.submit(plan('turn-b', [action('stop', 'text', 'present', 'stop-turn'), action('later', 'board')]));
    expect(stopped.status).toBe('failed');
    expect(stopped.actions[1]).toMatchObject({ status: 'skipped', code: 'EARLIER_ACTION_FAILED' });
    expect(events.some((event) => event.type === 'action.failed' && event.code === 'CAPABILITY_UNAVAILABLE')).toBe(true);
    expect(replaySessionEvents(events).turns.map((turn) => turn.status)).toEqual(['partial', 'failed']);
  });

  it('interrupts uncooperative work, calls adapter cancellation, and rejects stale emissions', async () => {
    const started = deferred<void>();
    const release = deferred<void>();
    const emitted: boolean[] = [];
    const cancel = vi.fn();
    const coordinator = new SessionCoordinator({ sessionId: 'session-3', participants: {
      text: { execute: async (_action, context) => { started.resolve(); await release.promise; emitted.push(context.emit({ type: 'late', payload: null })); }, cancel },
    } });
    const events: SessionEvent[] = [];
    coordinator.subscribe((event) => events.push(event));
    const pending = coordinator.submit(plan('turn-cancel', [action('long', 'text')]));
    await started.promise;
    expect(coordinator.interrupt('turn-cancel', 'student-interrupted')).toBe(true);
    expect((await pending).status).toBe('interrupted');
    release.resolve();
    await Promise.resolve();
    expect(cancel).toHaveBeenCalledOnce();
    expect(emitted).toEqual([false]);
    expect(events.at(-1)).toMatchObject({ type: 'turn.interrupted', reason: 'student-interrupted' });
    expect(replaySessionEvents(events).turns[0]?.status).toBe('interrupted');
  });

  it('rejects an emission from a completed action while a later action is still active', async () => {
    const secondStarted = deferred<void>();
    const releaseSecond = deferred<void>();
    let savedEmit: (() => boolean) | undefined;
    const coordinator = new SessionCoordinator({ sessionId: 'session-stale-action', participants: {
      text: { execute: async (current, context) => {
        if (current.id === 'first') { savedEmit = () => context.emit({ type: 'late', payload: null }); return; }
        secondStarted.resolve();
        await releaseSecond.promise;
      } },
    } });
    const pending = coordinator.submit(plan('turn-stale', [action('first', 'text'), action('second', 'text')]));
    await secondStarted.promise;
    expect(savedEmit?.()).toBe(false);
    releaseSecond.resolve();
    expect((await pending).status).toBe('completed');
  });

  it('times out one engine and continues with the next action', async () => {
    const events: SessionEvent[] = [];
    const coordinator = new SessionCoordinator({ sessionId: 'session-4', actionTimeoutMs: 10, participants: {
      text: { execute: () => new Promise(() => {}) },
      board: { execute: () => ({ rendered: true }) },
    } });
    coordinator.subscribe((event) => events.push(event));
    const answer = await coordinator.submit(plan('turn-timeout', [action('slow', 'text'), action('board', 'board')]));
    expect(answer.status).toBe('partial');
    expect(events.some((event) => event.type === 'action.failed' && event.code === 'TIMEOUT')).toBe(true);
    expect(answer.actions[1]).toMatchObject({ status: 'completed', result: { rendered: true } });
  });

  it('bounds pending work and turns, and allows queueing while one turn is active', async () => {
    const started = deferred<void>();
    const release = deferred<void>();
    const events: SessionEvent[] = [];
    const coordinator = new SessionCoordinator({ sessionId: 'session-5', maxPendingTurns: 1, maxTurnsPerSession: 3, participants: {
      text: { execute: async () => { started.resolve(); await release.promise; } },
    } });
    coordinator.subscribe((event) => events.push(event));
    const first = coordinator.submit(plan('turn-one', [action('one', 'text')]));
    await started.promise;
    const second = coordinator.submit(plan('turn-two', [action('two', 'text')]));
    expect(() => coordinator.submit(plan('turn-three', [action('three', 'text')]))).toThrowError(SessionSyncError);
    release.resolve();
    expect((await first).status).toBe('completed');
    expect((await second).status).toBe('completed');
    expect((await coordinator.submit(plan('turn-three', [action('three', 'text')]))).status).toBe('completed');
    expect(() => coordinator.submit(plan('turn-four', [action('four', 'text')]))).toThrowError(SessionSyncError);
    expect(replaySessionEvents(events).turns.map((turn) => turn.status)).toEqual(['completed', 'completed', 'completed']);
  });

  it('honors caller AbortSignal for an active turn and closes without stale work', async () => {
    const started = deferred<void>();
    const release = deferred<void>();
    const coordinator = new SessionCoordinator({ sessionId: 'session-6', participants: {
      voice: { execute: async () => { started.resolve(); await release.promise; } },
    } });
    const controller = new AbortController();
    const events: SessionEvent[] = [];
    coordinator.subscribe((event) => events.push(event));
    const pending = coordinator.submit(plan('turn-abort', [action('voice', 'voice')]), { signal: controller.signal });
    await started.promise;
    controller.abort('request-cancelled');
    expect((await pending).status).toBe('interrupted');
    release.resolve();
    await coordinator.close();
    expect(events.at(-1)?.type).toBe('session.closed');
    expect(() => coordinator.submit(plan('turn-late', [action('late', 'voice')]))).toThrowError(SessionSyncError);
    expect(replaySessionEvents(events).closed).toBe(true);
  });

  it('rejects malformed plans and invalid participant output', async () => {
    const coordinator = new SessionCoordinator({ sessionId: 'session-7', participants: { text: { execute: () => Number.NaN } } });
    const cycle: Record<string, unknown> = {};
    cycle['self'] = cycle;
    expect(() => coordinator.submit({ ...plan('cycle', [action('cycle', 'text')]), actions: [{ ...action('cycle', 'text'), payload: cycle }] })).toThrowError(SessionSyncError);
    const answer = await coordinator.submit(plan('invalid-output', [action('invalid', 'text')]));
    expect(answer.status).toBe('partial');
    expect(answer.actions[0]).toMatchObject({ status: 'failed', code: 'INVALID_RESULT' });
  });

  it('replay rejects stale sequence and stale actions', () => {
    const events: SessionEvent[] = [];
    const coordinator = new SessionCoordinator({ sessionId: 'session-8', participants: { text: { execute: () => {} } } });
    coordinator.subscribe((event) => events.push(event));
    return coordinator.submit(plan('turn-replay', [action('once', 'text')])).then(() => {
      const shifted = events.map((event, index) => index === 2 ? { ...event, sequence: 99 } : event);
      expect(() => replaySessionEvents(shifted)).toThrow(TypeError);
      expect(() => replaySessionEvents([...events, events[2]!])).toThrow(TypeError);
    });
  });
});
