import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { FeedbackInbox } from '../FeedbackInbox';
import { AdminMessageCenter } from '../AdminMessageCenter';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Messages & Notifications · nerdlyy.tech Admin' };
export default async function AdminMessagesPage() {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin/messages');
  const { data: isAdmin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || isAdmin !== true) notFound();
  return <div><AdminMessageCenter/><FeedbackInbox/></div>;
}
