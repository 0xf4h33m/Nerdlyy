import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../../src/server/request-body';
import { TERMS_VERSION } from '../../../../../src/lib/legal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

/**
 * Completes the first-party Google ID-token flow after Supabase has issued
 * the browser session. Signup terms are recorded only after this endpoint
 * confirms the authenticated user from the Supabase SSR session cookies.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return response({ error: 'Cross-origin requests are not allowed.' }, 403);
  }

  const parsed = await readBoundedJson(request, 2_048);
  if (!parsed.ok) {
    return response({ error: 'The sign-in completion request is invalid.' }, parsed.status);
  }

  const payload = parsed.value;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return response({ error: 'The sign-in completion request is invalid.' }, 400);
  }

  const values = payload as Record<string, unknown>;
  const mode = values.mode;
  if (mode !== 'signin' && mode !== 'signup') {
    return response({ error: 'Choose sign in or create account.' }, 400);
  }
  if (mode === 'signup' && values.termsAccepted !== true) {
    return response({ error: 'Accept the Terms of Service before creating an account.' }, 400);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return response({ error: 'The new session could not be verified. Please sign in again.' }, 401);
    }

    if (mode === 'signup') {
      const { error: termsError } = await supabase.auth.updateUser({
        data: {
          terms_accepted: true,
          terms_version: TERMS_VERSION,
          terms_accepted_at: new Date().toISOString(),
        },
      });
      if (termsError) {
        console.error('auth.google.terms.acceptance_record_failed', termsError);
        return response({ ok: true, termsRecorded: false });
      }
    }

    return response({ ok: true, termsRecorded: mode === 'signup' });
  } catch (error) {
    console.error('auth.google.completion_failed', error);
    return response({ error: 'The sign-in session could not be completed.' }, 503);
  }
}
