import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../../src/server/request-body';
import { getTurnstileConfiguration, verifyTurnstileToken } from '../../../../../src/server/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return response({ error: 'Cross-origin requests are not allowed.' }, 403);

  const parsed = await readBoundedJson(request, 4_096);
  if (!parsed.ok) return response({ error: parsed.status === 413 ? 'The password request is too large.' : 'The password request is invalid.' }, parsed.status);
  if (typeof parsed.value !== 'object' || parsed.value === null || Array.isArray(parsed.value)) {
    return response({ error: 'Enter a valid password.' }, 400);
  }

  const body = parsed.value as Record<string, unknown>;
  const password = typeof body.password === 'string' ? body.password : '';
  const captchaToken = typeof body.captchaToken === 'string' ? body.captchaToken.trim() : '';
  if (password.length < 8 || password.length > 256 || [...password].some((character) => { const code = character.charCodeAt(0); return code < 0x20 || code === 0x7f; })) {
    return response({ error: 'Use a password with at least 8 characters.' }, 400);
  }
  if (captchaToken.length > 2_048) return response({ error: 'The security token is not valid. Please try again.' }, 400);

  const turnstile = getTurnstileConfiguration();
  if (turnstile.misconfigured) {
    console.error('auth.password.turnstile_configuration_mismatch');
    return response({ error: 'Password security verification is not configured correctly.' }, 503);
  }
  if (turnstile.enabled) {
    if (!captchaToken) return response({ error: 'Complete the security check before updating your password.' }, 400);
    const verification = await verifyTurnstileToken(captchaToken, 'auth-password-update');
    if (!verification.ok) {
      return response({ error: verification.reason === 'unavailable'
        ? 'The security service is temporarily unavailable. Please try again.'
        : 'The security check expired or could not be verified. Complete it again.' }, verification.reason === 'unavailable' ? 503 : 400);
    }
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return response({ error: 'Your password-reset session is no longer valid. Request a new reset link.' }, 401);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      console.warn('auth.password.update_failed', { code: error.code ?? 'unknown' });
      return response({ error: error.message || 'Your password could not be updated.' }, 400);
    }
    return response({ ok: true });
  } catch (error) {
    console.error('auth.password.update_unavailable', { reason: error instanceof Error ? error.name : 'unknown' });
    return response({ error: 'Your password could not be updated right now. Please try again.' }, 503);
  }
}
