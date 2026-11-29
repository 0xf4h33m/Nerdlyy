import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Activity, BookOpen, MessageSquareText, ShieldCheck, Users, UserRound } from 'lucide-react';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import styles from './admin.module.css';

export const metadata: Metadata = { title: 'Admin overview' };
export const dynamic = 'force-dynamic';

type AdminOverview = {
  accounts: number;
  profiles: number;
  sessions: number;
  lessonTurns: number;
  aiRequestsToday: number;
  adminEmails: string[];
  asOf: string;
};

function parseOverview(value: unknown): AdminOverview | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const count = (key: string) => data[key];
  if (![count('accounts'), count('profiles'), count('sessions'), count('lessonTurns'), count('aiRequestsToday')]
    .every((item) => typeof item === 'number' && Number.isSafeInteger(item) && item >= 0)) return null;
  if (!Array.isArray(data.adminEmails) || !data.adminEmails.every((email) => typeof email === 'string')
    || typeof data.asOf !== 'string') return null;
  return {
    accounts: data.accounts as number,
    profiles: data.profiles as number,
    sessions: data.sessions as number,
    lessonTurns: data.lessonTurns as number,
    aiRequestsToday: data.aiRequestsToday as number,
    adminEmails: data.adminEmails as string[],
    asOf: data.asOf,
  };
}

const numberFormat = new Intl.NumberFormat('en');

export default async function AdminPage() {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin');

  const { data: isAdmin, error: accessError } = await supabase.rpc('is_nerdlyy_admin');
  if (accessError || isAdmin !== true) notFound();

  const { data, error } = await supabase.rpc('get_nerdlyy_admin_overview');
  if (error) throw new Error('Admin overview could not be loaded.');
  const overview = parseOverview(data);
  if (!overview) throw new Error('Admin overview response was invalid.');

  const cards = [
    { label: 'Accounts', value: overview.accounts, note: 'Registered learner accounts', icon: Users },
    { label: 'Profiles', value: overview.profiles, note: 'Learner profiles created', icon: UserRound },
    { label: 'Classroom sessions', value: overview.sessions, note: 'Saved teaching sessions', icon: BookOpen },
    { label: 'Lesson turns', value: overview.lessonTurns, note: 'Saved question and answer turns', icon: MessageSquareText },
    { label: 'AI requests', value: overview.aiRequestsToday, note: 'Last 24 hours', icon: Activity },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.headingIcon}><ShieldCheck size={21} aria-hidden="true" /></div>
          <div>
            <span className={styles.eyebrow}>NERDLYY · ADMIN</span>
            <h1>Platform overview</h1>
            <p>Live totals from the production learning backend.</p>
          </div>
        </header>

        <section className={styles.stats} aria-label="Platform statistics">
          {cards.map(({ label, value, note, icon: Icon }) => (
            <article className={styles.card} key={label}>
              <span className={styles.cardIcon}><Icon size={18} aria-hidden="true" /></span>
              <span className={styles.cardLabel}>{label}</span>
              <strong>{numberFormat.format(value)}</strong>
              <span className={styles.cardNote}>{note}</span>
            </article>
          ))}
        </section>

        <section className={styles.admins} aria-labelledby="admins-title">
          <div className={styles.sectionHeading}>
            <div><span className={styles.eyebrow}>ACCESS CONTROL</span><h2 id="admins-title">Admin accounts</h2></div>
            <span className={styles.secureBadge}><ShieldCheck size={14} aria-hidden="true" /> Protected by Supabase</span>
          </div>
          <ul className={styles.adminList}>
            {overview.adminEmails.map((email) => <li key={email}><span className={styles.statusDot} />{email}</li>)}
          </ul>
          <p className={styles.footnote}>
            Access was checked on the server for this request. Admin membership changes are managed through the Supabase migration workflow.
          </p>
        </section>

        <p className={styles.updated}>Updated {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(overview.asOf))} UTC</p>
      </div>
    </main>
  );
}
