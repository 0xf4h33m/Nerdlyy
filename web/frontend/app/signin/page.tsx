import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import SignInPage from '../../src/features/auth/pages/SignInPage';
import { authMessageFor } from '../../src/lib/auth/messages';
import { safeNextPath } from '../../src/lib/auth/redirect';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

function fallbackErrorCode(
  error: string | undefined,
  errorCode: string | undefined,
  description: string | undefined,
): string | undefined {
  if (!error && !errorCode) return undefined;
  const text = `${error ?? ''} ${errorCode ?? ''} ${description ?? ''}`.toLowerCase();
  if (text.includes('access_denied')) return 'oauth-denied';
  if (text.includes('expired')) return 'email-link-expired';
  if (text.includes('provider') && text.includes('not enabled')) return 'oauth-provider-unavailable';
  return 'oauth-callback-failed';
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    message?: string;
    error?: string;
    error_code?: string;
    error_description?: string;
  }>;
}) {
  const query = await searchParams;
  const messageCode =
    query.message ?? fallbackErrorCode(query.error, query.error_code, query.error_description);
  const initialMessage = authMessageFor(messageCode);

  if (!initialMessage && getSupabasePublicEnv()) {
    let signedIn = false;
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      signedIn = Boolean(user);
    } catch {
      // A transient auth outage should not take the sign-in page down.
    }
    if (signedIn) redirect(safeNextPath(query.next, undefined, '/classroom'));
  }

  return <SignInPage nextPath={query.next} initialMessage={initialMessage} />;
}
