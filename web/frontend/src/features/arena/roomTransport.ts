'use client';

import { createSupabaseBrowserClient } from '../../lib/supabase/browser';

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
  onRemoteStatus?(status: 'connected' | 'unavailable'): void;
}

const CHANNEL_PREFIX = 'nerdlyy-arena-room-';

/**
 * The subset of Supabase's RealtimeChannel that the room transport uses.
 * Typing it locally keeps the transport independent of version-specific
 * generic overloads while still matching the real channel API.
 */
interface RealtimeBroadcastChannel {
  on(
    type: 'broadcast',
    filter: { event: string },
    callback: (payload: { payload?: Envelope }) => void,
  ): unknown;
  subscribe(callback: (status: string) => void): unknown;
  send(message: { type: 'broadcast'; event: string; payload: Envelope }): unknown;
  unsubscribe(): unknown;
}

/**
 * Same-browser tabs always work through BroadcastChannel. Cross-browser
 * rooms use Supabase Realtime broadcast when the project is configured.
 * Duplicate deliveries are filtered by envelope id.
 */
export function createRoomTransport(options: TransportOptions): RoomTransport {
  const name = CHANNEL_PREFIX + options.code.toUpperCase();
  const seen = new Set<string>();
  let counter = 0;
  let closed = false;
  let local: BroadcastChannel | null = null;
  let remote: RealtimeBroadcastChannel | null = null;
  let remoteReady = false;
  const remoteQueue: Envelope[] = [];

  const deliver = (envelope: Envelope) => {
    if (!envelope || envelope.from === options.selfId) return;
    if (seen.has(envelope.id)) return;
    seen.add(envelope.id);
    if (seen.size > 400) {
      const first = seen.values().next().value;
      if (first) seen.delete(first);
    }
    try {
      options.onMessage(envelope.message, envelope.from);
    } catch {
      // A malformed peer message must not break the room loop.
    }
  };

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      local = new BroadcastChannel(name);
      local.onmessage = (event: MessageEvent<Envelope>) => deliver(event.data);
    } catch {
      local = null;
    }
  }

  try {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(name, {
      config: { broadcast: { self: false } },
    }) as unknown as RealtimeBroadcastChannel;
    channel.on('broadcast', { event: 'arena' }, (payload: { payload?: Envelope }) => {
      if (payload?.payload) deliver(payload.payload);
    });
    channel.subscribe((status) => {
      if (closed) return;
      if (status === 'SUBSCRIBED') {
        remoteReady = true;
        options.onRemoteStatus?.('connected');
        while (remoteQueue.length > 0) {
          const envelope = remoteQueue.shift();
          if (envelope) {
            void channel.send({ type: 'broadcast', event: 'arena', payload: envelope });
          }
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        options.onRemoteStatus?.('unavailable');
      }
    });
    remote = channel;
  } catch {
    options.onRemoteStatus?.('unavailable');
  }

  return {
    send(message: WireMessage) {
      if (closed) return;
      const envelope: Envelope = {
        id: `${options.selfId}-${Date.now().toString(36)}-${++counter}`,
        from: options.selfId,
        message,
      };
      try {
        local?.postMessage(envelope);
      } catch {
        // The local channel may have been closed by another tab.
      }
      if (remote) {
        if (remoteReady) {
          void remote.send({ type: 'broadcast', event: 'arena', payload: envelope });
        } else {
          remoteQueue.push(envelope);
          if (remoteQueue.length > 40) remoteQueue.shift();
        }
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
      if (remote) {
        try {
          void remote.unsubscribe();
        } catch {
          // Realtime may already be disconnected.
        }
      }
    },
  };
}
