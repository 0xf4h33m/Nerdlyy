import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getRequestSupabase(request);
    if (!auth) return reply({ error: 'Sign in to use Friends and Challenges.' }, 401);
    const resource = request.nextUrl.searchParams.get('resource') ?? 'overview';

    if (resource === 'directory') {
      const raw = (request.nextUrl.searchParams.get('q') ?? '').trim();
      const q = raw.replace(/[^a-zA-Z0-9 _.-]/gu, '').slice(0, 32);
      if (q.length < 2) return reply({ learners: [] });
      const safe = q.replace(/[,%()]/gu, ' ').trim();
      const { data, error } = await auth.supabase.from('nerdlyy_connect_profile_cards')
        .select('user_id,display_name,avatar_url,community_username')
        .or('community_username.ilike.%' + safe + '%,display_name.ilike.%' + safe + '%')
        .neq('user_id', auth.user.id).limit(12);
      if (error) throw error;
      return reply({ learners: data ?? [] });
    }

    const userId = auth.user.id;
    const [friendships, incoming, outgoing, challenges] = await Promise.all([
      auth.supabase.from('nerdlyy_friendships').select('user_low,user_high,created_at')
        .or('user_low.eq.' + userId + ',user_high.eq.' + userId).order('created_at', { ascending: false }).limit(200),
      auth.supabase.from('nerdlyy_friend_requests').select('id,requester_id,recipient_id,status,created_at')
        .eq('recipient_id', userId).eq('status', 'pending').order('created_at', { ascending: false }).limit(50),
      auth.supabase.from('nerdlyy_friend_requests').select('id,requester_id,recipient_id,status,created_at')
        .eq('requester_id', userId).eq('status', 'pending').order('created_at', { ascending: false }).limit(50),
      auth.supabase.from('nerdlyy_friend_challenges').select('id,creator_id,invitee_id,subject_slug,topic_id,status,deadline_at,winner_id,result,created_at,completed_at')
        .or('creator_id.eq.' + userId + ',invitee_id.eq.' + userId).order('created_at', { ascending: false }).limit(100),
    ]);
    const error = friendships.error || incoming.error || outgoing.error || challenges.error;
    if (error) throw error;

    const friendIds = (friendships.data ?? []).map((row) => row.user_low === userId ? row.user_high : row.user_low);
    const counterpartIds = [...new Set([
      ...(incoming.data ?? []).map((row) => row.requester_id),
      ...(outgoing.data ?? []).map((row) => row.recipient_id),
      ...(challenges.data ?? []).map((row) => row.creator_id === userId ? row.invitee_id : row.creator_id),
    ])];
    const profileIds = [...new Set([...friendIds, ...counterpartIds])];
    const { data: profiles, error: profileError } = profileIds.length
      ? await auth.supabase.from('nerdlyy_connect_profile_cards')
        .select('user_id,display_name,avatar_url,community_username').in('user_id', profileIds)
      : { data: [], error: null };
    if (profileError) throw profileError;

    return reply({
      friends: friendIds.map((id) => (profiles ?? []).find((profile) => profile.user_id === id)).filter(Boolean),
      incoming: (incoming.data ?? []).map((item) => ({ ...item, profile: (profiles ?? []).find((profile) => profile.user_id === item.requester_id) ?? null })),
      outgoing: (outgoing.data ?? []).map((item) => ({ ...item, profile: (profiles ?? []).find((profile) => profile.user_id === item.recipient_id) ?? null })),
      challenges: (challenges.data ?? []).map((item) => ({ ...item,
        status: item.status === 'accepted' && new Date(item.deadline_at).getTime() <= Date.now() ? 'expired' : item.status,
        counterpart: (profiles ?? []).find((profile) => profile.user_id === (item.creator_id === userId ? item.invitee_id : item.creator_id)) ?? null,
        myRole: item.creator_id === userId ? 'creator' : 'invitee' })),
    });
  } catch (error) {
    console.error('learning.social_read_failed', error);
    return reply({ error: 'Friends and challenges could not be loaded.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const auth = await getRequestSupabase(request);
    if (!auth) return reply({ error: 'Sign in to use Friends and Challenges.' }, 401);
    const parsed = await readBoundedJson(request, 4_096);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'Request is too large.' : 'Invalid request.' }, parsed.status);
    if (!isRecord(parsed.value)) return reply({ error: 'Invalid request.' }, 400);

    const body = parsed.value;
    const action = body.action;
    let rpc: string;
    let args: Record<string, unknown>;
    if (action === 'friend-request' && typeof body.targetUserId === 'string' && UUID.test(body.targetUserId)) {
      rpc = 'request_nerdlyy_friend'; args = { p_target_user_id: body.targetUserId };
    } else if (action === 'friend-respond' && typeof body.requestId === 'string' && UUID.test(body.requestId) && typeof body.accept === 'boolean') {
      rpc = 'respond_nerdlyy_friend_request'; args = { p_request_id: body.requestId, p_accept: body.accept };
    } else if (action === 'challenge-create' && typeof body.friendId === 'string' && UUID.test(body.friendId)
      && ['physics','mathematics','computer-science'].includes(String(body.subjectSlug))) {
      rpc = 'create_nerdlyy_friend_challenge';
      args = { p_friend_id: body.friendId, p_subject_slug: body.subjectSlug, p_topic_id: null, p_deadline_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() };
    } else if (action === 'challenge-respond' && typeof body.challengeId === 'string' && UUID.test(body.challengeId) && typeof body.accept === 'boolean') {
      rpc = 'respond_nerdlyy_friend_challenge'; args = { p_challenge_id: body.challengeId, p_accept: body.accept };
    } else if (action === 'achievement-share' && typeof body.achievementKey === 'string'
      && /^[a-z0-9-]{2,64}$/u.test(body.achievementKey)
      && typeof body.channelId === 'string' && UUID.test(body.channelId)) {
      rpc = 'share_nerdlyy_achievement';
      args = { p_achievement_key: body.achievementKey, p_channel_id: body.channelId, p_client_nonce: crypto.randomUUID() };
    } else {
      return reply({ error: 'Choose a valid Friends or Challenge action.' }, 400);
    }

    const { data, error } = await auth.supabase.rpc(rpc, args);
    if (error) {
      const message = /friend|challenge|achievement|unavailable|blocked|accepted/i.test(error.message)
        ? error.message : 'The requested social action could not be completed.';
      return reply({ error: message }, error.code === '42501' ? 403 : error.code === 'P0002' ? 404 : 409);
    }
    return reply({ ok: true, result: data });
  } catch (error) {
    console.error('learning.social_action_failed', error);
    return reply({ error: 'The social action could not be completed.' }, 503);
  }
}
