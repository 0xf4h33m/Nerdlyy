import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
      const unread = await Promise.all(memberRows.map(async (membership) => {
        const { count, error } = await supabase.from('nerdlyy_connect_messages')
          .select('id', { count: 'exact', head: true })
          .eq('channel_id', membership.channel_id)
          .gt('created_at', membership.last_read_at)
          .neq('user_id', user.id);
        if (error) return [membership.channel_id, 0] as const;
        return [membership.channel_id, count ?? 0] as const;
      }));
      return reply({
        channels: channels ?? [],
        memberships: memberRows,
        unread: Object.fromEntries(unread),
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
      if (!channelId || !/^[0-9a-f-]{36}$/iu.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      let query = supabase.from('nerdlyy_connect_messages')
        .select('id,channel_id,user_id,client_nonce,parent_message_id,content,mentions,edited_at,deleted_at,created_at')
        .eq('channel_id', channelId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(50);
      if (before && beforeId && /^[0-9a-f-]{36}$/iu.test(beforeId)) {
        query = query.or('created_at.lt.' + before + ',and(created_at.eq.' + before + ',id.lt.' + beforeId + ')');
      } else if (before) {
        query = query.lt('created_at', before);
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
      if (!channelId || !/^[0-9a-f-]{36}$/iu.test(channelId)) return reply({ error: 'Choose a valid channel.' }, 400);
      const { data: members, error } = await supabase.from('nerdlyy_connect_memberships')
        .select('user_id,role,joined_at,last_read_at')
        .eq('channel_id', channelId)
        .order('joined_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      const ids = (members ?? []).map((member) => member.user_id);
      const { data: profiles, error: profileError } = ids.length
        ? await supabase.from('nerdlyy_connect_profile_cards').select('user_id,display_name,avatar_url,community_username,community_bio,community_interests').in('user_id', ids)
        : { data: [], error: null };
      if (profileError) throw profileError;
      return reply({ members: members ?? [], profiles: profiles ?? [] });
    }

    if (resource === 'search') {
      const term = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80);
      const channelId = request.nextUrl.searchParams.get('channelId');
      if (term.length < 2) return reply({ messages: [] });
      let query = supabase.from('nerdlyy_connect_messages')
        .select('id,channel_id,user_id,content,created_at')
        .ilike('content', '%' + term.replace(/[,%_]/gu, ' ') + '%')
        .is('deleted_at', null)
        .order('created_at', { ascending: false }).limit(30);
      if (channelId && /^[0-9a-f-]{36}$/iu.test(channelId)) query = query.eq('channel_id', channelId);
      const { data, error } = await query;
      if (error) throw error;
      return reply({ messages: data ?? [] });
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
    const raw = await request.text();
    if (Buffer.byteLength(raw, 'utf8') > 12_000) return reply({ error: 'This request is too large.' }, 413);
    let body: unknown;
    try { body = JSON.parse(raw) as unknown; } catch { return reply({ error: 'Invalid request.' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);

    const { supabase, user } = await authenticated();
    if (!user) return reply({ error: 'Sign in to use Nerdlyy Connect.' }, 401);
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
      signal: AbortSignal.timeout(18_000),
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
