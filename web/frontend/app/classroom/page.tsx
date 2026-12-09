import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ImmersiveRoom } from '../../src/features/room/ImmersiveRoom';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';

export const metadata: Metadata = { title: 'Classroom' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  // /classroom and /room are the same studio and now gate identically: the
  // room itself is open to everyone (guests get the AI Teacher through the
  // documented guest quota; /api/sessions and /api/lesson stay auth-gated
  // server-side). Previously only /classroom bounced guests to sign-in while
  // /room let them straight in — two doors, one feature.
  if (!getSupabasePublicEnv()) redirect('/signin?message=supabase-not-configured');
  return <ImmersiveRoom />;
}
