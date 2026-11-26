import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function hasSafeOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || new URL(origin).origin === request.nextUrl.origin;
}

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to open Arena rooms.' }, 401);

    const { data: memberships, error: membershipsError } = await supabase
      .from('nerdlyy_arena_members')
      .select('room_id')
      .eq('user_id', user.id)
      .eq('state', 'active');
    if (membershipsError) throw membershipsError;

    const roomIds = (memberships ?? []).map((item) => item.room_id);
    if (roomIds.length === 0) return response({ rooms: [] });

    const { data: rooms, error: roomsError } = await supabase
      .from('nerdlyy_arena_rooms')
      .select('id,room_code,created_by,mode,status,max_players,round_number,created_at,started_at')
      .in('id', roomIds)
      .order('created_at', { ascending: false });
    if (roomsError) throw roomsError;

    return response({ rooms: rooms ?? [] });
  } catch (error) {
    console.error('arena.rooms.list_failed', error);
    return response({ error: 'Arena rooms could not be loaded.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!hasSafeOrigin(request)) return response({ error: 'Cross-origin requests are not allowed.' }, 403);

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to create or join an Arena room.' }, 401);

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > 2_048) {
      return response({ error: 'The room request is too large.' }, 413);
    }

    let body: unknown;
    try { body = JSON.parse(rawBody) as unknown; }
    catch { return response({ error: 'The room request is not valid JSON.' }, 400); }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return response({ error: 'Enter valid room details.' }, 400);
    }

    const value = body as Record<string, unknown>;
    if (value.action === 'create') {
      const mode = value.mode;
      const maxPlayers = value.maxPlayers === undefined ? 4 : value.maxPlayers;
      if (
        !['race', 'golf', 'hp', 'royale'].includes(String(mode))
        || !Number.isInteger(maxPlayers) || Number(maxPlayers) < 2 || Number(maxPlayers) > 8
      ) {
        return response({ error: 'Choose a valid Arena mode and a room size from 2 to 8.' }, 400);
      }

      const { data, error } = await supabase.rpc('create_nerdlyy_arena_room', {
        p_mode: mode,
        p_max_players: maxPlayers,
      });
      if (error) throw error;

      const created = Array.isArray(data) ? data[0] : data;
      if (!created || typeof created.room_id !== 'string' || typeof created.room_code !== 'string') {
        throw new Error('Arena room creation returned an invalid response.');
      }
      return response({ room: { id: created.room_id, room_code: created.room_code } }, 201);
    }

    if (value.action === 'join') {
      const roomCode = typeof value.roomCode === 'string' ? value.roomCode.trim() : '';
      if (!/^[A-Fa-f0-9]{12}$/u.test(roomCode)) {
        return response({ error: 'Enter the 12-character room code.' }, 400);
      }

      const { data, error } = await supabase.rpc('join_nerdlyy_arena_room', {
        p_room_code: roomCode.toUpperCase(),
      });
      if (error) throw error;
      if (typeof data !== 'string') throw new Error('Arena room join returned an invalid response.');
      return response({ room: { id: data } }, 200);
    }

    return response({ error: 'Choose create or join.' }, 400);
  } catch (error) {
    console.error('arena.rooms.write_failed', error);
    const message = error instanceof Error && /room is full|no longer accepting|at least two|room owner/i.test(error.message)
      ? error.message
      : 'Arena could not complete that room action. Check that the Arena database migration has been applied.';
    return response({ error: message }, 503);
  }
}
