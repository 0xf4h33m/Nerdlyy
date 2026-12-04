import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { FriendsPage } from '../../src/features/social/components/FriendsPage';

export const metadata: Metadata = { title: 'Friends & Challenges' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/friends');
  return <FriendsPage />;
}
