import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { getRequestSupabase } from '../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { readBoundedJson } from '../../../src/server/request-body';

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
    const [{ data, error }, xpResult] = await Promise.all([
      supabase.rpc('list_nerdlyy_subject_leaderboard'),
      supabase.rpc('list_nerdlyy_learning_xp_leaderboard'),
    ]);
    if (error) throw error;
    const xpData = !xpResult.error && xpResult.data && typeof xpResult.data === 'object'
      ? xpResult.data as Record<string, unknown> : null;

    return json({
      ...(data && typeof data === 'object' ? data : {}),
      xpActive: Boolean(xpData?.ok),
      xpLeaders: Array.isArray(xpData?.leaders) ? xpData.leaders : [],
      xpMe: xpData?.me ?? null,
      xpTotalActive: Number(xpData?.totalActive) || 0,
      signedIn: Boolean(user),
      ok: true,
    });
  } catch (error) {
    console.error('leaderboard.read_failed', error);
    return json({
      ok: false,
      optinSupported: false,
      xpActive: false,
      signedIn,
      leaders: [],
      me: null,
      totalActive: 0,
      error: 'The current nerdlyy.tech leaderboard migration has not been applied yet.',
    }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return json({ error: 'Cross-origin requests are not allowed.' }, 403);
    }

    const parsed = await readBoundedJson(request, 4_096);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'The leaderboard preference request is too large.' : 'The leaderboard preference is not valid JSON.' }, parsed.status);
    const body = parsed.value;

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
    console.error('leaderboard.preference_failed', error);
    return json({ error: 'Your leaderboard privacy setting could not be saved.' }, 503);
  }
}
