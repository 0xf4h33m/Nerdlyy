import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { ConnectAdminPanel } from '../../../src/features/connect/admin/ConnectAdminPanel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Connect Moderation · Admin' };

export default async function ConnectAdminPage() {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin/connect');
  const { data: admin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || admin !== true) notFound();
  return <ConnectAdminPanel />;
}
