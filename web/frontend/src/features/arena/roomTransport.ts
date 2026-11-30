'use client';

export interface WirePlayer {
  id: string;
  name: string;
  host: boolean;
  bot: boolean;
  hp: number;
  eliminated: boolean;
}

export interface WireHello {
  kind: 'hello';
  player: WirePlayer;
}

export interface WireState {
  kind: 'state';
  snapshot: unknown;
}

export interface WireSubmit {
  kind: 'submit';
  submission: unknown;
}

export interface WireBye {
  kind: 'bye';
  playerId: string;
}

export interface WireError {
  kind: 'error';
  message: string;
}

export type WireMessage = WireHello | WireState | WireSubmit | WireBye | WireError;

interface Envelope {
  id: string;
  from: string;
  message: WireMessage;
}

export interface RoomTransport {
  send(message: WireMessage): void;
  close(): void;
}

export interface TransportOptions {
  code: string;
  selfId: string;
  onMessage(message: WireMessage, from: string): void;
  onRemoteStatus?(status: 'local-only' | 'unavailable'): void;
}

const CHANNEL_PREFIX = 'nerdlyy-local-arena-room-';

/**
 * Unranked local practice transport.
 *
 * Game state and submissions are intentionally never broadcast through
 * Supabase Realtime: clients must not trust another browser's claimed host,
 * player identity, score, HP, or round state. Cross-device/ranked matches use
 * the server-judged Arena API instead.
 */
export function createRoomTransport(options: TransportOptions): RoomTransport {
  const name = CHANNEL_PREFIX + options.code.toUpperCase();
  const seen = new Set<string>();
  let counter = 0;
  let closed = false;
  let local: BroadcastChannel | null = null;

  const deliver = (envelope: Envelope) => {
    if (!envelope || typeof envelope !== 'object'
      || typeof envelope.id !== 'string' || typeof envelope.from !== 'string'
      || !envelope.message || typeof envelope.message !== 'object'
      || envelope.from === options.selfId || seen.has(envelope.id)) return;

    seen.add(envelope.id);
    if (seen.size > 400) {
      const first = seen.values().next().value;
      if (first) seen.delete(first);
    }
    try {
      options.onMessage(envelope.message, envelope.from);
    } catch {
      // A malformed local-practice message must not break the room loop.
    }
  };

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      local = new BroadcastChannel(name);
      local.onmessage = (event: MessageEvent<Envelope>) => deliver(event.data);
      options.onRemoteStatus?.('local-only');
    } catch {
      local = null;
      options.onRemoteStatus?.('unavailable');
    }
  } else {
    options.onRemoteStatus?.('unavailable');
  }

  return {
    send(message: WireMessage) {
      if (closed || !local) return;
      const envelope: Envelope = {
        id: `${options.selfId}-${Date.now().toString(36)}-${++counter}`,
        from: options.selfId,
        message,
      };
      try {
        local.postMessage(envelope);
      } catch {
        // The local channel may have been closed by another tab.
      }
    },
    close() {
      if (closed) return;
      closed = true;
      try {
        local?.close();
      } catch {
        // Already closed.
      }
      local = null;
    },
  };
}
