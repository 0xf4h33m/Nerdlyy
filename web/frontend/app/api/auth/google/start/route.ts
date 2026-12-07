import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { getTurnstileConfiguration, verifyTurnstileToken } from '../../../../../src/server/turnstile';
import { GOOGLE_TERMS_COOKIE, TERMS_VERSION } from '../../../../../src/lib/legal';
import { readBoundedJson } from '../../../../../src/server/request-body';
const OAUTH_INITIATED_COOKIE = 'nerdlyy-oauth-initiated';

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

  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) return response({ error: parsed.status === 413 ? 'The sign-in request is too large.' : 'The sign-in request is not valid JSON.' }, parsed.status);
  const payload = parsed.value;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return response({ error: 'Complete the security check before continuing.' }, 400);
  }

  const values = payload as Record<string, unknown>;
  const mode = values.mode;
  const token = typeof values.captchaToken === 'string' ? values.captchaToken.trim() : '';
  if (mode === 'signup' && values.termsAccepted !== true) {
    return response({ error: 'Accept the Terms of Service before creating an account.' }, 400);
  }
  if (mode !== 'signin' && mode !== 'signup') {
    return response({ error: 'Choose sign in or create account, then try again.' }, 400);
  }
  if (token.length > 2_048) {
    return response({ error: 'The security token is not valid. Please try again.' }, 400);
  }

  // Keep OAuth consistent with the auth form: CAPTCHA is optional when both
  // Turnstile keys are absent, but a half-configured integration fails closed.
  const turnstile = getTurnstileConfiguration();
  if (turnstile.misconfigured) {
    console.error('auth.google.turnstile_configuration_mismatch');
    return response({ error: 'Google sign-in security is not configured correctly. Please try again later.' }, 503);
  }
  if (turnstile.enabled) {
    if (!token) {
      return response({ error: 'Wait for the security check to finish, then try again.' }, 400);
    }
    const verification = await verifyTurnstileToken(token, mode === 'signup' ? 'auth-signup' : 'auth-signin');
    if (!verification.ok) {
      if (verification.reason === 'unavailable') {
        return response({ error: 'The security service is temporarily unavailable. Please try again.' }, 503);
      }
      return response({ error: 'The security check expired or could not be verified. Complete it again.' }, 400);
    }
  }

  try {
    const supabase = await createSupabaseServerClient();
    const callbackUrl = new URL('/auth/callback', request.nextUrl.origin).toString();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Request only the OpenID Connect identity scopes needed for sign-in.
        // Do not request access to Gmail, Drive, Calendar or other Google APIs.
        scopes: 'openid email profile',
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

    const result = response({ url: authorizationUrl.toString() });
    // Proof that THIS browser began an OAuth flow with the server: the client
    // hash-mode verifier refuses token hashes without this short-lived marker,
    // so a crafted link cannot inject a session into a victim's browser.
    result.cookies.set({
      name: OAUTH_INITIATED_COOKIE,
      value: crypto.randomUUID(),
      httpOnly: false,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 10 * 60,
    });
    if (mode === 'signup') {
      result.cookies.set({
        name: GOOGLE_TERMS_COOKIE,
        value: TERMS_VERSION,
        httpOnly: true,
        secure: request.nextUrl.protocol === 'https:',
        sameSite: 'lax',
        path: '/',
        maxAge: 10 * 60,
      });
    }
    return result;
  } catch (error) {
    console.error('auth.google.oauth_route_failed', error);
    return response({ error: 'Google sign-in could not be started. Please try again.' }, 503);
  }
}
