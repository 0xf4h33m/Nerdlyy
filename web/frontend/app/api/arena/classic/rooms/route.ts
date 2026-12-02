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

function safeOrigin(request: NextRequest): boolean {
  return isSameOriginRequest(request);
}

function validRoomCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
}

async function getClient(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, true);
  return auth?.supabase ?? null;
}

async function parseBody(request: NextRequest): Promise<{ body: Record<string, unknown> | null; status: 400 | 413 }> {
  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) return { body: null, status: parsed.status };
  if (!parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) return { body: null, status: 400 };
  return { body: parsed.value as Record<string, unknown>, status: 400 };
}

function rpcStatus(error: { code?: string; message?: string }): number {
  if (error.code === '42501') return 403;
  if (error.code === 'P0002') return 404;
  if (error.code === 'P0001' && /full/i.test(error.message ?? '')) return 409;
  if (error.code === '22023') return 400;
  return 503;
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await getClient(request);
    if (!supabase) return reply({ error: 'Sign in to browse public Classic Arena rooms.' }, 401);
    const { data, error } = await supabase.rpc('list_nerdlyy_classic_arena_rooms');
    if (error) throw error;
    return reply({ rooms: data ?? [] });
  } catch (error) {
    console.error('classic_arena.lobby_list_failed', error);
    return reply({ error: 'Public rooms could not be loaded. You can still join by room ID.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!safeOrigin(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await parseBody(request);
    const body = parsed.body;
    if (!body) return reply({ error: 'Enter valid Classic Arena room details.' }, parsed.status);

    const supabase = await getClient(request);
    if (!supabase) {
      return reply({ error: 'Sign in is required for authenticated, cross-device Classic Arena rooms.' }, 401);
    }

    if (body.action === 'join') {
      const roomCode = typeof body.code === 'string' ? body.code.toUpperCase() : '';
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 16) : '';
      if (!validRoomCode(roomCode) || !displayName) {
        return reply({ error: 'A valid six-character room ID and display name are required.' }, 400);
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) return reply({ error: 'Sign in again to join this room.' }, 401);
      const { data: profile } = await supabase.from('nerdlyy_profiles')
        .select('avatar_url').eq('user_id', user.id).maybeSingle();
      const metadataAvatar = user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
      const avatarUrl = typeof profile?.avatar_url === 'string' && profile.avatar_url.startsWith('https://')
        ? profile.avatar_url
        : typeof metadataAvatar === 'string' && metadataAvatar.startsWith('https://') ? metadataAvatar : null;
      const { data, error } = await supabase.rpc('join_nerdlyy_classic_arena_room', {
        p_room_code: roomCode,
        p_display_name: displayName,
        p_avatar_url: avatarUrl,
      });
      if (error) return reply({ error: error.message }, rpcStatus(error));
      if (!data || typeof data.peerId !== 'string' || typeof data.isHost !== 'boolean') {
        throw new Error('Room membership returned an invalid server identity.');
      }
      return reply({ ok: true, membership: data });
    }

    const roomCode = typeof body.code === 'string' ? body.code.toUpperCase() : '';
    const hostName = typeof body.hostName === 'string' ? body.hostName.trim().slice(0, 16) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
    const mode = body.mode;
    const difficulty = body.difficulty;
    const rounds = body.rounds;
    const timeLimit = body.timeLimit;
    const stake = body.stake;
    const maxPlayers = body.maxPlayers;
    const visibility = body.visibility;

    if (
      !validRoomCode(roomCode)
      || !hostName
      || !title
      || !['race', 'golf', 'hp', 'royale'].includes(String(mode))
      || !['starter', 'easy', 'medium', 'hard'].includes(String(difficulty))
      || ![1, 3, 5].includes(Number(rounds))
      || ![0, 2, 5, 10].includes(Number(timeLimit))
      || ![0, 10, 25, 50].includes(Number(stake))
      || ![2, 3, 4, 6, 8].includes(Number(maxPlayers))
      || !['public', 'private'].includes(String(visibility))
    ) {
      return reply({ error: 'Some Classic Arena room settings are invalid.' }, 400);
    }

    const { data, error } = await supabase.rpc('register_nerdlyy_classic_arena_room', {
      p_room_code: roomCode,
      p_host_name: hostName,
      p_title: title,
      p_mode: mode,
      p_difficulty: difficulty,
      p_rounds: Number(rounds),
      p_time_limit: Number(timeLimit),
      p_stake: Number(stake),
      p_max_players: Number(maxPlayers),
      p_visibility: visibility,
    });
    if (error) return reply({ error: error.message }, rpcStatus(error));
    if (data !== true) throw new Error('Classic Arena room registration did not complete.');
    return reply({ ok: true, code: roomCode }, 201);
  } catch (error) {
    console.error('classic_arena.lobby_write_failed', error);
    return reply({ error: 'Classic Arena could not complete that room action.' }, 503);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!safeOrigin(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await parseBody(request);
    const body = parsed.body;
    if (!body || !validRoomCode(typeof body.code === 'string' ? body.code.toUpperCase() : null)) {
      return reply({ error: 'A valid six-character room ID is required.' }, parsed.status);
    }

    const supabase = await getClient(request);
    if (!supabase) return reply({ error: 'Sign in as the room host to keep it listed.' }, 401);

    const { data, error } = await supabase.rpc('heartbeat_nerdlyy_classic_arena_room', {
      p_room_code: String(body.code).toUpperCase(),
      p_players: Number.isInteger(body.players) ? Number(body.players) : 1,
    });
    if (error) return reply({ error: error.message }, rpcStatus(error));
    return reply({ ok: data === true });
  } catch (error) {
    console.error('classic_arena.lobby_heartbeat_failed', error);
    return reply({ error: 'The public room heartbeat could not be updated.' }, 503);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!safeOrigin(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await parseBody(request);
    const body = parsed.body;
    if (!body || !validRoomCode(typeof body.code === 'string' ? body.code.toUpperCase() : null)) {
      return reply({ error: 'A valid six-character room ID is required.' }, parsed.status);
    }

    const supabase = await getClient(request);
    if (!supabase) return reply({ error: 'Sign in as the room host to remove its public listing.' }, 401);

    const { data, error } = await supabase.rpc('close_nerdlyy_classic_arena_room', {
      p_room_code: String(body.code).toUpperCase(),
    });
    if (error) return reply({ error: error.message }, rpcStatus(error));
    return reply({ ok: data === true });
  } catch (error) {
    console.error('classic_arena.lobby_close_failed', error);
    return reply({ error: 'The room listing could not be closed.' }, 503);
  }
}
