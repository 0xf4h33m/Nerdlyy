import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function validRoomCode(value: string | null): value is string {
  return typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
}

function rpcStatus(error: { code?: string; message?: string }): number {
  if (error.code === '42501') return 403;
  if (error.code === 'P0002') return 404;
  if (error.code === 'P0001' && /closed/i.test(error.message ?? '')) return 409;
  if (error.code === '57014') return 429;
  if (error.code === '22023') return 400;
  return 503;
}

export async function GET(request: NextRequest) {
  try {
    const roomCode = request.nextUrl.searchParams.get('code')?.toUpperCase() ?? null;
    const afterRaw = request.nextUrl.searchParams.get('after') ?? '0';
    const after = Number(afterRaw);
    if (!validRoomCode(roomCode) || !Number.isSafeInteger(after) || after < 0) {
      return reply({ error: 'A valid room ID and event cursor are required.' }, 400);
    }

    const auth = await getRequestSupabase(request, undefined, true);
    if (!auth) return reply({ error: 'Sign in and join the room to receive Arena events.' }, 401);

    const { data, error } = await auth.supabase.rpc('read_nerdlyy_classic_arena_events', {
      p_room_code: roomCode,
      p_after: after,
      p_limit: 200,
    });
    if (error) return reply({ error: error.message }, rpcStatus(error));
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Arena event read returned an invalid response.');
    }
    return reply(data);
  } catch (error) {
    console.error('classic_arena.events_read_failed', error);
    return reply({ error: 'Arena events could not be loaded.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await readBoundedJson(request, 24_576);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'The Arena event is too large.' : 'The Arena event is not valid JSON.' }, parsed.status);
    const body = parsed.value;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return reply({ error: 'Enter a valid Arena event.' }, 400);
    }

    const value = body as Record<string, unknown>;
    const roomCode = typeof value.code === 'string' ? value.code.toUpperCase() : '';
    const eventType = typeof value.type === 'string' ? value.type : '';
    const payload = value.payload;
    if (!/^[A-Z0-9]{6}$/.test(roomCode) || !/^[a-z-]{1,24}$/.test(eventType)
      || (payload !== undefined && (!payload || typeof payload !== 'object' || Array.isArray(payload)))) {
      return reply({ error: 'The Arena event fields are invalid.' }, 400);
    }

    const auth = await getRequestSupabase(request, undefined, true);
    if (!auth) return reply({ error: 'Sign in and join the room to send Arena events.' }, 401);

    const { data, error } = await auth.supabase.rpc('publish_nerdlyy_classic_arena_event', {
      p_room_code: roomCode,
      p_event_type: eventType,
      p_payload: payload ?? {},
    });
    if (error) return reply({ error: error.message }, rpcStatus(error));
    return reply({ ok: true, seq: data });
  } catch (error) {
    console.error('classic_arena.events_publish_failed', error);
    return reply({ error: 'The Arena event could not be sent.' }, 503);
  }
}
