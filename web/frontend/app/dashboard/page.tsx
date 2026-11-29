import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookOpen, Clock3, MessageSquareText, Sparkles } from 'lucide-react';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { SignOutButton } from '../../src/features/dashboard/components/SignOutButton';
import { ThemeToggle } from '../../src/components/layout/ThemeToggle';
import styles from './dashboard.module.css';

export const metadata: Metadata = { title: 'My learning' };
export const dynamic = 'force-dynamic';

type RecentTurn = { turn_id: string; session_id: string; response: { response?: { text?: string }; teaching?: { intent?: string } }; created_at: string };

export default async function Page() {
  if (!getSupabasePublicEnv()) return <main className={styles.page}><div className={styles.empty}><Sparkles /><h1>Your learning, in one place.</h1><p>Add Supabase project credentials to enable accounts and saved progress.</p><Link href="/">Back home</Link></div></main>;
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect('/signin?next=/dashboard');
  const db = auth;
  const [sessionsQuery, turnsQuery, recentQuery, profileQuery, adminQuery] = await Promise.all([
    db.from('nerdlyy_sessions').select('session_id,status,updated_at').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id),
    db.from('nerdlyy_turns').select('turn_id', { count: 'exact', head: true }).eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id),
    db.from('nerdlyy_turns').select('turn_id,session_id,response,created_at').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8),
    db.from('nerdlyy_profiles').select('display_name').eq('user_id', user.id).maybeSingle(),
    db.rpc('is_nerdlyy_admin'),
  ]);
  if (sessionsQuery.error || turnsQuery.error || recentQuery.error || profileQuery.error) throw new Error('Learning history could not be loaded.');
  const sessions = sessionsQuery.data ?? [];
  const recent = (recentQuery.data ?? []) as RecentTurn[];
  const shortName = profileQuery.data?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Learner';
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.kicker}>YOUR LEARNING SPACE</span><h1>Welcome back, {shortName}.</h1><p>Your lessons stay here so you can pick up where you left off.</p></div><div className={styles.headerActions}><ThemeToggle /><Link href="/classroom" className={styles.primaryLink}>Continue learning <Sparkles size={16} /></Link>{adminQuery.data === true && <Link href="/admin" className={styles.profileLink}>Admin</Link>}<Link href="/profile" className={styles.profileLink}>Profile</Link><SignOutButton /></div></header>
    <section className={styles.stats} aria-label="Learning summary">
      <article className={styles.stat}><span className={styles.statIcon}><MessageSquareText size={18} /></span><span className={styles.statLabel}>Lesson turns</span><strong>{turnsQuery.count ?? 0}</strong><span className={styles.statCaption}>Saved explanations and questions</span></article>
      <article className={styles.stat}><span className={styles.statIcon}><BookOpen size={18} /></span><span className={styles.statLabel}>Classroom sessions</span><strong>{sessions.length}</strong><span className={styles.statCaption}>Your learning conversations</span></article>
      <article className={styles.stat}><span className={styles.statIcon}><Clock3 size={18} /></span><span className={styles.statLabel}>Last lesson</span><strong className={styles.dateValue}>{recent[0] ? new Date(recent[0].created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}</strong><span className={styles.statCaption}>{recent[0] ? 'Keep building on what you learned' : 'Start your first conversation'}</span></article>
    </section>
    <section className={styles.history} aria-labelledby="history-title"><div className={styles.sectionHeading}><div><span className={styles.kicker}>YOUR HISTORY</span><h2 id="history-title">Recent lessons</h2></div><Link href="/classroom">Open classroom <span aria-hidden="true">→</span></Link></div>
      {recent.length ? <div className={styles.turnList}>{recent.map((turn) => {
        const responseText = turn.response?.response?.text || 'Lesson response saved.';
        return <article className={styles.turn} key={turn.turn_id}><span className={styles.turnMark}><BookOpen size={17} /></span><div className={styles.turnCopy}><h3>{turn.response?.teaching?.intent?.replaceAll('-', ' ') || 'Lesson turn'}</h3><p>{responseText.length > 180 ? `${responseText.slice(0, 180)}…` : responseText}</p><time dateTime={turn.created_at}>{new Date(turn.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></div><Link className={styles.openTurn} href={`/classroom?session=${encodeURIComponent(turn.session_id)}`} aria-label="Continue lesson">→</Link></article>;
      })}</div> : <div className={styles.emptyHistory}><div className={styles.emptyIcon}><Sparkles size={22} /></div><h3>Your first lesson is waiting.</h3><p>Ask Teacher to explain something, work through an example, or help you revise.</p><Link href="/classroom" className={styles.primaryLink}>Start a lesson <Sparkles size={16} /></Link></div>}
    </section>
  </main>;
}
