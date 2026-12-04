import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { noIndexMetadata } from '../../src/lib/seo';
import { ConnectPage } from '../../src/features/connect/ConnectPage';

export const dynamic = 'force-dynamic';
export const metadata = noIndexMetadata('nerdlyy.tech Connect');

export default async function NerdlyyConnectRoute() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/signin?next=/connect');
  return <ConnectPage />;
}
