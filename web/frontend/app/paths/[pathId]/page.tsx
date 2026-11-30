import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { PathsPage } from '../../../src/features/paths/PathsPage';
export const metadata: Metadata = { title: 'Learning Path' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const db = await createSupabaseServerClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) redirect('/signin?next=/paths');
  return <PathsPage />;
}
