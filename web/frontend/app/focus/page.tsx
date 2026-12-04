import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { FocusPage } from '../../src/features/focus/FocusPage';

export const metadata: Metadata = { title: 'Nerdlyy Focus' };
export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ goal?: string | string[]; tab?: string | string[] }>;
const tabs = ['overview','goals','tasks','timer','schedule','insights'] as const;

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const db = await createSupabaseServerClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) redirect('/signin?next=/focus');
  const params = await searchParams;
  const initialTab = typeof params.tab === 'string' && tabs.includes(params.tab as typeof tabs[number])
    ? params.tab as typeof tabs[number] : 'overview';
  const initialGoal = typeof params.goal === 'string' && params.goal.trim().length >= 8
    ? params.goal.trim().slice(0, 240) : '';
  return <FocusPage initialTab={initialTab} initialGoal={initialGoal} />;
}
