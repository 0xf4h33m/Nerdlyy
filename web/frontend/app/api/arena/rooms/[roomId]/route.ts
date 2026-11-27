import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function hasSafeOrigin(request: NextRequest) {
  return isSameOriginRequest(request);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(roomId)) {
      return response({ error: 'That Arena room does not exist.' }, 404);
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to view this Arena room.' }, 401);

    const { data: room, error: roomError } = await supabase
      .from('nerdlyy_arena_rooms')
      .select('id,room_code,created_by,mode,status,max_players,round_number,created_at,started_at')
      .eq('id', roomId)
      .maybeSingle();
    if (roomError) throw roomError;
    if (!room) return response({ error: 'This room was not found or you are not a member.' }, 404);

    const [{ data: members, error: membersError }, { data: submissions, error: submissionsError }] =
      await Promise.all([
        supabase.from('nerdlyy_arena_members')
          .select('user_id,display_name,state,joined_at')
          .eq('room_id', roomId)
          .order('joined_at', { ascending: true }),
        supabase.from('nerdlyy_arena_submissions')
          .select('id,user_id,round_number,judge_status,submitted_at')
          .eq('room_id', roomId)
          .order('submitted_at', { ascending: false })
          .limit(32),
      ]);
    if (membersError) throw membersError;
    if (submissionsError) throw submissionsError;

    return response({ room, isOwner: room.created_by === user.id, members: members ?? [], submissions: submissions ?? [] });
  } catch (error) {
    console.error('arena.room.read_failed', error);
    return response({ error: 'Arena room details could not be loaded.' }, 503);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> },
) {
  try {
    if (!hasSafeOrigin(request)) return response({ error: 'Cross-origin requests are not allowed.' }, 403);

    const { roomId } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(roomId)) {
      return response({ error: 'That Arena room does not exist.' }, 404);
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to use this Arena room.' }, 401);

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > 20_000) {
      return response({ error: 'The Arena request is too large.' }, 413);
    }

    let body: unknown;
    try { body = JSON.parse(rawBody) as unknown; }
    catch { return response({ error: 'The Arena request is not valid JSON.' }, 400); }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return response({ error: 'Enter a valid Arena action.' }, 400);
    }

    const value = body as Record<string, unknown>;
    if (value.action === 'start') {
      const { data, error } = await supabase.rpc('start_nerdlyy_arena_room', {
        p_room_id: roomId,
      });
      if (error) throw error;
      return response({ started: data === true });
    }

    if (value.action === 'submit') {
      const sourceCode = typeof value.sourceCode === 'string' ? value.sourceCode : '';
      if (!sourceCode.trim() || sourceCode.length > 16_000) {
        return response({ error: 'Python code must contain 1 to 16000 characters.' }, 400);
      }

      const { data, error } = await supabase.rpc('submit_nerdlyy_arena_solution', {
        p_room_id: roomId,
        p_source_code: sourceCode,
      });
      if (error) throw error;
      return response({
        submissionId: data,
        status: 'pending',
        message: 'Submission stored. It will not be scored until the isolated judge service is connected.',
      }, 202);
    }

    return response({ error: 'Choose start or submit.' }, 400);
  } catch (error) {
    console.error('arena.room.action_failed', error);
    const message = error instanceof Error && /active room membership|room owner|at least two|cannot be started/i.test(error.message)
      ? error.message
      : 'Arena could not complete that action. Check the room state and database migration.';
    return response({ error: message }, 503);
  }
}
