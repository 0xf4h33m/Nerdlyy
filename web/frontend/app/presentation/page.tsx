import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { PresentationDeck } from './PresentationDeck';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Nerdlyy presentation',
  description: 'Private Nerdlyy product presentation for administrators.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

/**
 * The presentation is an internal, administrator-only surface. Access is
 * checked server-side against the same e-mail allowlist used by /admin; a
 * non-admin learner gets a 404 and signed-out visitors are sent to sign in.
 */
export default async function Page() {
  if (!getSupabasePublicEnv()) notFound();

  const supabase = await createSupabaseServerClient();
  // Signed-out visitors legitimately have no session: AuthSessionMissingError
  // must fall through to the sign-in redirect rather than crash the page.
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') throw authError;
  if (!user) redirect('/signin?next=/presentation');

  const { data: isAdmin, error: adminError } = await supabase.rpc('is_nerdlyy_admin');
  if (adminError || isAdmin !== true) notFound();

  return <PresentationDeck presenterEmail={user.email ?? 'Administrator'} />;
}
