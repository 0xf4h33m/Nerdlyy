import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { TestYourselfAdmin } from '../../../src/features/test-yourself/TestYourselfAdmin';

export const metadata: Metadata = { title: 'Test Yourself question bank' };
export const dynamic = 'force-dynamic';

export default async function TestYourselfAdminPage() {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin/test-yourself');
  const { data, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || data !== true) notFound();
  return <TestYourselfAdmin />;
}
