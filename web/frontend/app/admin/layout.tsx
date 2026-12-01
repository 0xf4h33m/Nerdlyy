import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import styles from './shell.module.css';

const links = [
  ['Overview', '/admin'], ['Messages', '/admin/messages'], ['Users', '/admin/users'],
  ['AI controls', '/admin/ai'], ['Admin access', '/admin/access'], ['Arena', '/admin/arena'],
  ['Audit log', '/admin/audit'], ['Connect moderation', '/admin/connect'], ['Test Yourself', '/admin/test-yourself'],
  ['System health', '/admin/health'],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin');
  const { data: isAdmin, error } = await supabase.rpc('is_nerdlyy_admin');
  if (error || isAdmin !== true) notFound();
  return <div className={styles.shell}><aside className={styles.sidebar}><div className={styles.brand}><span>NERDLYY</span><strong>Admin workspace</strong></div><nav aria-label="Admin sections">{links.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}</nav><div className={styles.identity}><span>Signed in as</span><strong>{user.email || 'Administrator'}</strong></div></aside><main className={styles.main}>{children}</main></div>;
}
