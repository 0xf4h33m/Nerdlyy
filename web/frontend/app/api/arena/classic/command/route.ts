import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { getSupabasePublicEnv } from '../../../../../src/lib/supabase/env';
import { readBoundedJson } from '../../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await readBoundedJson(request, 24_576);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'The Arena command is too large.' : 'Invalid Arena command JSON.' }, parsed.status);
    const body = parsed.value;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid Arena command.' }, 400);
    const action = (body as Record<string, unknown>).action;
    if (!['start', 'submit', 'finish'].includes(String(action))) return reply({ error: 'Unsupported Arena command.' }, 400);

    const auth = await getRequestSupabase(request, undefined, true);
    if (!auth) return reply({ error: 'Sign in to use server-judged Arena.' }, 401);
    const authorization = request.headers.get('authorization');
    const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const { data: { session } } = bearer
      ? { data: { session: null } }
      : await auth.supabase.auth.getSession();
    const accessToken = bearer || session?.access_token;
    const config = getSupabasePublicEnv();
    if (!accessToken) return reply({ error: 'Your Arena sign-in session could not be verified. Refresh your sign-in and try again.' }, 401);
    if (!config) return reply({ error: 'Arena authentication is unavailable.' }, 503);

    const upstream = await fetch(`${config.url}/functions/v1/arena-judge`, {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(60_000),
    });
    const payload: unknown = await upstream.json().catch(() => ({ error: 'The Arena judge returned an invalid response.' }));
    return reply(payload, upstream.status);
  } catch (error) {
    console.error('classic_arena.command_failed', error);
    return reply({ error: 'The Arena server could not complete this action.' }, 503);
  }
}
