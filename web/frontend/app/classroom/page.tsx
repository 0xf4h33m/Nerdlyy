import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LiveClassroom } from '../../src/features/classroom/components/LiveClassroom';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Classroom' };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const { session } = await searchParams;
  if (!getSupabasePublicEnv()) return <LiveClassroom initialNotice="Add the Supabase URL and anon key to the web environment to sign in and save lessons." />;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/classroom');
  return <LiveClassroom requestedSessionId={session} />;
}
