import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { AdminWorkspace } from './AdminWorkspace';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) redirect('/signin?next=/admin');
  const { data: isAdmin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || isAdmin !== true) notFound();
  return <AdminWorkspace email={user.email || 'Administrator'}>{children}</AdminWorkspace>;
}
