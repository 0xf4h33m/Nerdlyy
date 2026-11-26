import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { getRequestSupabase } from '../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

async function getClientAndUser(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, false);
  return auth ? { supabase: auth.supabase, user: auth.user } : null;
}

export async function GET(request: NextRequest) {
  let signedIn = false;
  try {
    const auth = await getClientAndUser(request);
    const config = getSupabasePublicEnv();
    if (!auth && !config) throw new Error('Supabase public configuration is missing.');
    const supabase = auth?.supabase ?? createClient(config!.url, config!.key, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const user = auth?.user ?? null;
    signedIn = Boolean(user);
    const { data, error } = await supabase.rpc('list_nerdlyy_subject_leaderboard');
    if (error) throw error;

    return json({
      ...(data && typeof data === 'object' ? data : {}),
      signedIn: Boolean(user),
      ok: true,
    });
  } catch (error) {
    console.error('legacy_leaderboard.read_failed', error);
    return json({
      ok: false,
      optinSupported: false,
      xpActive: false,
      signedIn,
      leaders: [],
      me: null,
      totalActive: 0,
      error: 'The current Nerdlyy leaderboard migration has not been applied yet.',
    }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return json({ error: 'Cross-origin requests are not allowed.' }, 403);
    }

    const raw = await request.text();
    if (Buffer.byteLength(raw, 'utf8') > 4096) {
      return json({ error: 'The leaderboard preference request is too large.' }, 413);
    }

    let body: unknown;
    try { body = JSON.parse(raw) as unknown; }
    catch { return json({ error: 'The leaderboard preference is not valid JSON.' }, 400); }

    if (!body || typeof body !== 'object' || Array.isArray(body)
      || typeof (body as Record<string, unknown>).optIn !== 'boolean') {
      return json({ error: 'Choose whether you want to appear on the public leaderboard.' }, 400);
    }

    const auth = await getClientAndUser(request);
    if (!auth) return json({ error: 'Sign in to change your leaderboard privacy setting.' }, 401);
    const { supabase } = auth;

    const { data, error } = await supabase.rpc('set_nerdlyy_leaderboard_opt_in', {
      p_enabled: (body as { optIn: boolean }).optIn,
    });
    if (error) throw error;

    return json({ ok: true, optIn: data === true });
  } catch (error) {
    console.error('legacy_leaderboard.preference_failed', error);
    return json({ error: 'Your leaderboard privacy setting could not be saved.' }, 503);
  }
}
