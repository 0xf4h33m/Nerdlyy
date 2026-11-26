import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '../../src/components/auth/AuthPanel';
import { safeNextPath } from '../../src/lib/auth/redirect';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Create account' };
export const dynamic = 'force-dynamic';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const query = await searchParams;
  const next = safeNextPath(query.next, undefined, '/classroom');

  if (getSupabasePublicEnv()) {
    let signedIn = false;
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      signedIn = Boolean(user);
    } catch {
      // Keep the form usable if the auth service is briefly unavailable.
    }
    if (signedIn) redirect(next);
  }

  return <AuthPanel mode="signup" nextPath={next} />;
}
