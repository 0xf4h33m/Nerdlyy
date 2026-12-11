import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { AdminWorkspace } from './AdminWorkspace';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  // Supabase reports AuthSessionMissingError for every signed-out visitor;
  // that is the normal "no user" case, not a failure. Only genuine auth
  // backend failures should throw; guests must reach the sign-in redirect.
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') throw authError;
  if (!user) redirect('/signin?next=/admin');
  const { data: isAdmin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || isAdmin !== true) notFound();
  return <AdminWorkspace email={user.email || 'Administrator'}>{children}</AdminWorkspace>;
}
