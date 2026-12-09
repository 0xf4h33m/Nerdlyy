import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { createPathsAdminClient } from '../../../src/server/paths-admin';
import { readBoundedJson } from '../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function authenticated() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null };
  return { supabase, user };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await authenticated();
    if (!user) return reply({ error: 'Sign in to use Nerdlyy Connect.' }, 401);
    const resource = request.nextUrl.searchParams.get('resource') ?? 'channels';

    if (resource === 'channels') {
      const [{ data: channels, error: channelsError }, { data: memberships, error: membershipsError }] = await Promise.all([
        supabase.from('nerdlyy_connect_channel_directory').select('*').order('member_count', { ascending: false }),
        supabase.from('nerdlyy_connect_memberships').select('channel_id,last_read_at,role').eq('user_id', user.id),
      ]);
      if (channelsError) throw channelsError;
      if (membershipsError) throw membershipsError;
      const memberRows = memberships ?? [];
      const { data: unreadRows, error: unreadError } = await supabase.rpc('get_nerdlyy_connect_unread_counts');
      if (unreadError) throw unreadError;
      const unread = (unreadRows ?? []).map((row: { channel_id: string; unread_count: number | string }) => [row.channel_id, Number(row.unread_count) || 0] as const);
      return reply({
        channels: channels ?? [],
        memberships: memberRows,
        unread: Object.fromEntries(unread),
      });
    }

    if (resource === 'profile-card') {
      const channelId = request.nextUrl.searchParams.get('channelId') ?? '';
      const targetUserId = request.nextUrl.searchParams.get('userId') ?? '';
      if (!UUID_PATTERN.test(channelId) || !UUID_PATTERN.test(targetUserId)) {
        return reply({ error: 'Choose a valid learner profile.' }, 400);
      }

      // A profile preview is available only to learners who share the channel.
      const [{ data: ownMembership, error: ownMembershipError }, { data: profile, error: profileError }] = await Promise.all([
        supabase.from('nerdlyy_connect_memberships').select('channel_id')
          .eq('channel_id', channelId).eq('user_id', user.id).maybeSingle(),
        supabase.from('nerdlyy_connect_profile_cards')
          .select('display_name,avatar_url,community_username,community_bio,community_interests')
          .eq('user_id', targetUserId).maybeSingle(),
      ]);
      if (ownMembershipError || profileError) throw ownMembershipError ?? profileError;
      if (!ownMembership) return reply({ error: 'Join this channel to view learner profiles.' }, 403);

      const admin = createPathsAdminClient();
      const [{ data: targetMembership, error: targetMembershipError }, { data: account, error: accountError }] = await Promise.all([
        admin.from('nerdlyy_connect_memberships').select('user_id')
          .eq('channel_id', channelId).eq('user_id', targetUserId).maybeSingle(),
        admin.auth.admin.getUserById(targetUserId),
      ]);
      if (targetMembershipError || accountError) throw targetMembershipError ?? accountError;
      if (!targetMembership || !account.user) return reply({ error: 'This learner is not a member of the selected channel.' }, 404);

      return reply({
        profile: profile ?? { display_name: 'Nerdlyy learner', avatar_url: null, community_username: null, community_bio: '', community_interests: [] },
        memberSince: account.user.created_at ?? null,
      });
    }

    if (resource === 'my-profile') {
      const { data, error } = await supabase.from('nerdlyy_connect_profile_cards')
        .select('user_id,display_name,avatar_url,community_username,community_bio,community_interests')
        .eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      return reply({ profile: data ?? null });
    }

    if (resource === 'messages') {
      const channelId = request.nextUrl.searchParams.get('channelId');
      const before = request.nextUrl.searchParams.get('before');
      const beforeId = request.nextUrl.searchParams.get('beforeId');
      if (!channelId || !UUID_PATTERN.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      const beforeTime = before ? Date.parse(before) : null;
      if (before && !Number.isFinite(beforeTime)) return reply({ error: 'Invalid message cursor.' }, 400);
      const beforeTimestamp = beforeTime === null ? null : new Date(beforeTime).toISOString();
      let query = supabase.from('nerdlyy_connect_messages')
        .select('id,channel_id,user_id,client_nonce,parent_message_id,content,mentions,edited_at,deleted_at,created_at')
        .eq('channel_id', channelId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(50);
      if (beforeTimestamp && beforeId && UUID_PATTERN.test(beforeId)) {
        query = query.or('created_at.lt.' + beforeTimestamp + ',and(created_at.eq.' + beforeTimestamp + ',id.lt.' + beforeId + ')');
      } else if (beforeTimestamp) {
        query = query.lt('created_at', beforeTimestamp);
      }
      const { data: rows, error } = await query;
      if (error) throw error;
      const messages = (rows ?? []).reverse();
      const ids = messages.map((message) => message.id);
      const authors = [...new Set(messages.map((message) => message.user_id))];
      const [{ data: profiles, error: profileError }, { data: reactions, error: reactionError }, { data: pins, error: pinError }] = await Promise.all([
        authors.length ? supabase.from('nerdlyy_connect_profile_cards').select('user_id,display_name,avatar_url,community_username').in('user_id', authors) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from('nerdlyy_connect_reactions').select('message_id,user_id,emoji').in('message_id', ids) : Promise.resolve({ data: [], error: null }),
        supabase.from('nerdlyy_connect_pins').select('message_id').eq('channel_id', channelId),
      ]);
      if (profileError || reactionError || pinError) throw profileError ?? reactionError ?? pinError;
      return reply({
        messages,
        profiles: profiles ?? [],
        reactions: reactions ?? [],
        pinnedMessageIds: (pins ?? []).map((pin) => pin.message_id),
        hasMore: messages.length === 50,
      });
    }

    if (resource === 'members') {
      const channelId = request.nextUrl.searchParams.get('channelId');
      if (!channelId || !UUID_PATTERN.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      const { data: ownMembership, error: ownMembershipError } = await supabase.from('nerdlyy_connect_memberships')
        .select('channel_id').eq('channel_id', channelId).eq('user_id', user.id).maybeSingle();
      if (ownMembershipError) throw ownMembershipError;
      if (!ownMembership) return reply({ error: 'Join this channel to view its members.' }, 403);
      // Read the roster through the server client after verifying the caller's
      // own membership. Peer clients never receive other members' read markers.
      const admin = createPathsAdminClient();
      const { data: members, error } = await admin.from('nerdlyy_connect_memberships')
        .select('user_id,role,joined_at')
        .eq('channel_id', channelId)
        .order('joined_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      const ids = (members ?? []).map((member) => member.user_id);
      const { data: profiles, error: profileError } = ids.length
        ? await supabase.from('nerdlyy_connect_profile_cards')
          .select('user_id,display_name,avatar_url,community_username,community_bio,community_interests').in('user_id', ids)
        : { data: [], error: null };
      if (profileError) throw profileError;
      // Keep the member roster separate from presence. Never expose online
      // identities, profile cards, or user IDs through the presence response.
      return reply({ members: members ?? [], profiles: profiles ?? [] });
    }

    if (resource === 'online-count') {
      const channelId = request.nextUrl.searchParams.get('channelId');
      if (!channelId || !UUID_PATTERN.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      const { data: ownMembership, error: ownMembershipError } = await supabase.from('nerdlyy_connect_memberships')
        .select('channel_id').eq('channel_id', channelId).eq('user_id', user.id).maybeSingle();
      if (ownMembershipError) throw ownMembershipError;
      if (!ownMembership) return reply({ error: 'Join this channel to view its activity.' }, 403);
      const admin = createPathsAdminClient();
      const { count, error } = await admin.from('nerdlyy_connect_presence')
        .select('user_id', { count: 'exact', head: true })
        .eq('channel_id', channelId)
        .gte('last_seen_at', new Date(Date.now() - 75_000).toISOString());
      if (error) throw error;
      return reply({ onlineCount: count ?? 0 });
    }

    if (resource === 'search') {
      const term = (request.nextUrl.searchParams.get('q') ?? '').trim().replace(/[,%_\\]/gu, ' ').replace(/\s+/gu, ' ').slice(0, 80);
      const channelId = request.nextUrl.searchParams.get('channelId');
      if (!channelId || !UUID_PATTERN.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      if (term.length < 3) return reply({ messages: [], minimumLength: 3 });
      const query = supabase.from('nerdlyy_connect_messages')
        .select('id,channel_id,user_id,parent_message_id,content,created_at')
        .ilike('content', '%' + term + '%')
        .is('deleted_at', null)
        .eq('channel_id', channelId)
        .order('created_at', { ascending: false }).limit(30);
      const { data, error } = await query;
      if (error) throw error;
      const authorIds = [...new Set((data ?? []).map((message) => message.user_id))];
      const { data: profiles, error: profileError } = authorIds.length
        ? await supabase.from('nerdlyy_connect_profile_cards').select('user_id,display_name,avatar_url,community_username').in('user_id', authorIds)
        : { data: [], error: null };
      if (profileError) throw profileError;
      return reply({ messages: data ?? [], profiles: profiles ?? [] });
    }

    if (resource === 'admin') {
      const { data: { session } } = await supabase.auth.getSession();
      const config = getSupabasePublicEnv();
      if (!session?.access_token || !config) return reply({ error: 'Administrator session unavailable.' }, 401);
      const upstream = await fetch(config.url.replace(/\/$/u, '') + '/functions/v1/nerdlyy-connect', {
        method: 'POST',
        headers: { apikey: config.key, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'admin-data' }), cache: 'no-store', signal: AbortSignal.timeout(18_000),
      });
      const raw = await upstream.text();
      let data: unknown;
      try { data = JSON.parse(raw) as unknown; } catch { data = { error: 'Community service returned an invalid response.' }; }
      return reply(data, upstream.status);
    }

    if (resource === 'notifications') {
      const { data, error } = await supabase.from('nerdlyy_connect_notifications')
        .select('id,channel_id,message_id,kind,title,body,read_at,created_at')
        .eq('user_id', user.id).order('created_at', { ascending: false }).limit(30);
      if (error) throw error;
      return reply({ notifications: data ?? [] });
    }

    return reply({ error: 'Unknown Connect resource.' }, 400);
  } catch (error) {
    console.error('connect.read_failed', error);
    return reply({ error: 'Nerdlyy Connect could not load this information.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await readBoundedJson(request, 12_000);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'This request is too large.' : 'Invalid request.' }, parsed.status);
    const body = parsed.value;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);

    const { supabase, user } = await authenticated();
    if (!user) return reply({ error: 'Sign in to use Nerdlyy Connect.' }, 401);

    // Presence identity comes from the verified session, never from a client payload.
    if ((body as { action?: unknown }).action === 'presence-heartbeat') {
      const channelId = (body as { channelId?: unknown }).channelId;
      if (typeof channelId !== 'string' || !UUID_PATTERN.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      const admin = createPathsAdminClient();
      const { data: membership, error: membershipError } = await admin.from('nerdlyy_connect_memberships')
        .select('channel_id').eq('channel_id', channelId).eq('user_id', user.id).maybeSingle();
      if (membershipError) throw membershipError;
      if (!membership) return reply({ error: 'Join this channel before sending presence.' }, 403);
      const { error: presenceError } = await admin.from('nerdlyy_connect_presence').upsert(
        { channel_id: channelId, user_id: user.id, last_seen_at: new Date().toISOString() },
        { onConflict: 'channel_id,user_id' },
      );
      if (presenceError) throw presenceError;
      return reply({ ok: true });
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return reply({ error: 'Your session expired. Sign in again.' }, 401);
    const config = getSupabasePublicEnv();
    if (!config) return reply({ error: 'Community services are not configured.' }, 503);

    const upstream = await fetch(config.url.replace(/\/$/u, '') + '/functions/v1/nerdlyy-connect', {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: 'Bearer ' + session.access_token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(30_000),
    });
    const text = await upstream.text();
    let result: unknown;
    try { result = JSON.parse(text) as unknown; } catch { result = { error: 'Community service returned an invalid response.' }; }
    return reply(result, upstream.status);
  } catch (error) {
    console.error('connect.action_proxy_failed', error);
    return reply({ error: 'Nerdlyy Connect could not complete that action. Please try again.' }, 503);
  }
}
