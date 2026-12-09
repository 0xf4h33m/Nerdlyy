import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { AdminManagement } from './AdminManagement';

export async function AdminToolPage({ view }: { view: 'users' | 'ai' | 'access' | 'arena' | 'audit' }) {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) redirect('/signin?next=/admin/' + view);
  const { data: isAdmin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || isAdmin !== true) notFound();
  return <AdminManagement currentAdminEmail={user.email ?? ''} currentUserId={user.id} view={view} />;
}
