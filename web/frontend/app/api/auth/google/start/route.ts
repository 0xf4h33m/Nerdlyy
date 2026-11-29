import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { verifyTurnstileToken } from '../../../../../src/server/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return response({ error: 'Cross-origin requests are not allowed.' }, 403);
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > 8_192) {
    return response({ error: 'The sign-in request is too large.' }, 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return response({ error: 'The sign-in request is not valid JSON.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return response({ error: 'Complete the security check before continuing.' }, 400);
  }

  const values = payload as Record<string, unknown>;
  const mode = values.mode;
  const token = typeof values.captchaToken === 'string' ? values.captchaToken.trim() : '';
  if ((mode !== 'signin' && mode !== 'signup') || !token || token.length > 2_048) {
    return response({ error: 'Complete the security check before continuing.' }, 400);
  }

  const verification = await verifyTurnstileToken(token, mode === 'signup' ? 'auth-signup' : 'auth-signin');
  if (!verification.ok) {
    if (verification.reason === 'missing-secret') {
      console.error('auth.google.turnstile_secret_missing');
      return response({ error: 'Google sign-in security verification is not configured yet.' }, 503);
    }
    if (verification.reason === 'unavailable') {
      return response({ error: 'The security service is temporarily unavailable. Please try again.' }, 503);
    }
    return response({ error: 'The security check expired or could not be verified. Complete it again.' }, 400);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const callbackUrl = new URL('/auth/callback', request.nextUrl.origin).toString();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
        queryParams: { prompt: 'select_account' },
      },
    });

    if (error) {
      console.error('auth.google.oauth_start_failed', error);
      return response({ error: 'Google sign-in could not be started. Please try again.' }, 502);
    }
    if (!data.url) {
      return response({ error: 'Google sign-in did not return an authorization URL.' }, 502);
    }

    const supabaseConfig = getSupabasePublicEnv();
    const authorizationUrl = new URL(data.url);
    if (
      !supabaseConfig
      || authorizationUrl.origin !== new URL(supabaseConfig.url).origin
      || authorizationUrl.pathname !== '/auth/v1/authorize'
    ) {
      console.error('auth.google.oauth_url_untrusted');
      return response({ error: 'Google sign-in returned an invalid authorization URL.' }, 502);
    }

    return response({ url: authorizationUrl.toString() });
  } catch (error) {
    console.error('auth.google.oauth_route_failed', error);
    return response({ error: 'Google sign-in could not be started. Please try again.' }, 503);
  }
}
