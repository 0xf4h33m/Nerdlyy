import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ImmersiveRoom } from '../../src/features/room/ImmersiveRoom';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Classroom' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!getSupabasePublicEnv()) redirect('/signin?next=%2Fclassroom&message=supabase-not-configured');
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/classroom');
  return <ImmersiveRoom />;
}
