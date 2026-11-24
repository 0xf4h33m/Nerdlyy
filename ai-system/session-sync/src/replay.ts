import { Value } from 'typebox/value';
import { SessionEventSchema, type SessionEvent, type SessionSnapshot, type SessionTurnResult } from './contracts.js';

export function replaySessionEvents(values: readonly unknown[]): SessionSnapshot {
  let sessionId: string | undefined;
  let sequence = 0;
  let closed = false;
  let activeTurn: string | undefined;
  const turns = new Map<string, { status: 'queued' | 'active' | SessionTurnResult['status']; actions: string[]; actionStates: Map<string, 'started' | 'completed' | 'failed' | 'skipped'>; started: boolean }>();

  for (const value of values) {
    if (!Value.Check(SessionEventSchema, value)) throw new TypeError('Event log contains an invalid Session Sync event.');
    const event = value as SessionEvent;
    if (closed || (sessionId !== undefined && event.sessionId !== sessionId) || event.sequence !== sequence) {
      throw new TypeError('Event log has a closed-session, session-ID, or sequence violation.');
    }
    sessionId = event.sessionId;
    sequence += 1;
    if (event.type === 'session.closed') { closed = true; continue; }
    const turnId = event.turnId;
    switch (event.type) {
      case 'turn.queued':
        if (turns.has(turnId)) throw new TypeError('Event log has an invalid queued turn transition.');
        turns.set(turnId, { status: 'queued', actions: [], actionStates: new Map(), started: false });
        break;
      case 'turn.started': {
        const turn = turns.get(turnId);
        if (!turn || turn.status !== 'queued' || turn.started || activeTurn !== undefined) throw new TypeError('Event log has an invalid started turn transition.');
        turn.started = true;
        turn.status = 'active';
        activeTurn = turnId;
        break;
      }
      case 'action.started': {
        const turn = requireActive(turns, turnId, activeTurn);
        if (turn.actionStates.has(event.actionId)) throw new TypeError('Event log repeats an action ID.');
        turn.actions.push(event.actionId);
        turn.actionStates.set(event.actionId, 'started');
        break;
      }
      case 'participant.event': {
        const turn = requireActive(turns, turnId, activeTurn);
        if (turn.actionStates.get(event.actionId) !== 'started') throw new TypeError('Event log emits an event for a stale action.');
        break;
      }
      case 'action.completed':
      case 'action.failed':
      case 'action.skipped':
        requireActive(turns, turnId, activeTurn);
        {
          const turn = turns.get(turnId)!;
          if (event.type === 'action.skipped') {
            if (turn.actionStates.has(event.actionId)) throw new TypeError('Event log skips an action that already started.');
            turn.actions.push(event.actionId);
            turn.actionStates.set(event.actionId, 'skipped');
          } else {
            if (turn.actionStates.get(event.actionId) !== 'started') throw new TypeError('Event log completes an action that was not active.');
            turn.actionStates.set(event.actionId, event.type === 'action.completed' ? 'completed' : 'failed');
          }
        }
        break;
      case 'turn.completed': {
        const turn = requireActive(turns, turnId, activeTurn);
        turn.status = event.status;
        activeTurn = undefined;
        break;
      }
      case 'turn.failed': {
        const turn = requireActive(turns, turnId, activeTurn);
        turn.status = 'failed';
        activeTurn = undefined;
        break;
      }
      case 'turn.interrupted': {
        const turn = turns.get(turnId);
        if (!turn || (turn.started && activeTurn !== turnId) || (!turn.started && turn.status !== 'queued')) throw new TypeError('Event log interrupts a turn that is not active or queued.');
        turn.status = 'interrupted';
        if (activeTurn === turnId) activeTurn = undefined;
        break;
      }
    }
  }
  return Object.freeze({
    version: '1', sessionId: sessionId ?? '', lastSequence: sequence - 1, closed,
    ...(activeTurn === undefined ? {} : { activeTurnId: activeTurn }),
    turns: Object.freeze([...turns].map(([turnId, turn]) => Object.freeze({ turnId, status: turn.status, actions: Object.freeze([...turn.actions]) }))),
  }) as SessionSnapshot;
}

function requireActive(
  turns: ReadonlyMap<string, { status: 'queued' | 'active' | SessionTurnResult['status']; actions: string[]; actionStates: Map<string, 'started' | 'completed' | 'failed' | 'skipped'>; started: boolean }>,
  turnId: string,
  activeTurn: string | undefined,
) {
  const turn = turns.get(turnId);
  if (!turn || !turn.started || activeTurn !== turnId) throw new TypeError('Event log contains an event for a stale turn.');
  return turn;
}
