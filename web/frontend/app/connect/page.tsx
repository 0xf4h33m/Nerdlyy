import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { ConnectPage } from '../../src/features/connect/ConnectPage';

export const dynamic = 'force-dynamic';

export default async function NerdlyyConnectRoute() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/signin?next=/connect');
  return <ConnectPage />;
}
