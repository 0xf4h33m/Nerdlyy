import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ClassroomSettingsPage } from '../../../src/features/room/settings/ClassroomSettingsPage';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Classroom Settings' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!getSupabasePublicEnv()) redirect('/signin?message=supabase-not-configured');
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/classroom/settings');
  return <ClassroomSettingsPage />;
}
