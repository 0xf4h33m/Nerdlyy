import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import {
  Activity, ArrowUpRight, BookOpen, CheckCircle2, ShieldAlert,
  ShieldCheck, Sparkles, UserCheck, UserPlus, Users,
} from 'lucide-react';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import styles from './admin.module.css';
import { AdminManagement } from './AdminManagement';
import { FeedbackInbox } from './FeedbackInbox';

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

type SignupDay = { date: string; day: string; count: number };
type AdminDashboard = {
  totalUsers: number;
  activeUsers7d: number;
  newUsers7d: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  suspendedUsers: number;
  profiledUsers: number;
  completedProfiles: number;
  aiRequests24h: number;
  signupsByDay: SignupDay[];
  asOf: string;
};

function parseOverview(value: unknown): AdminOverview | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const keys = ['accounts', 'profiles', 'sessions', 'lessonTurns', 'aiRequestsToday'];
  if (!keys.every((key) => typeof data[key] === 'number' && Number.isSafeInteger(data[key]) && (data[key] as number) >= 0)) return null;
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

function parseDashboard(value: unknown): AdminDashboard | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const numericKeys = [
    'totalUsers', 'activeUsers7d', 'newUsers7d', 'verifiedUsers', 'unverifiedUsers',
    'suspendedUsers', 'profiledUsers', 'completedProfiles', 'aiRequests24h',
  ];
  if (!numericKeys.every((key) => typeof data[key] === 'number' && Number.isSafeInteger(data[key]) && (data[key] as number) >= 0)) return null;
  if (typeof data.asOf !== 'string' || !Array.isArray(data.signupsByDay)) return null;
  const signupsByDay = data.signupsByDay as unknown[];
  if (signupsByDay.length !== 7 || !signupsByDay.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return false;
    const day = item as Record<string, unknown>;
    return typeof day.date === 'string' && typeof day.day === 'string'
      && typeof day.count === 'number' && Number.isSafeInteger(day.count) && day.count >= 0;
  })) return null;
  return {
    totalUsers: data.totalUsers as number,
    activeUsers7d: data.activeUsers7d as number,
    newUsers7d: data.newUsers7d as number,
    verifiedUsers: data.verifiedUsers as number,
    unverifiedUsers: data.unverifiedUsers as number,
    suspendedUsers: data.suspendedUsers as number,
    profiledUsers: data.profiledUsers as number,
    completedProfiles: data.completedProfiles as number,
    aiRequests24h: data.aiRequests24h as number,
    signupsByDay: signupsByDay as SignupDay[],
    asOf: data.asOf,
  };
}

const numberFormat = new Intl.NumberFormat('en');
const percent = (part: number, total: number) => total > 0 ? Math.round((part / total) * 100) : 0;

export default async function AdminPage() {
  if (!getSupabasePublicEnv()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/admin');

  const { data: isAdmin, error: accessError } = await supabase.rpc('is_nerdlyy_admin');
  if (accessError || isAdmin !== true) notFound();

  const [{ data: overviewData, error: overviewError }, { data: dashboardData, error: dashboardError }] = await Promise.all([
    supabase.rpc('get_nerdlyy_admin_overview'),
    supabase.rpc('get_nerdlyy_admin_dashboard'),
  ]);
  if (overviewError) throw new Error('Admin overview could not be loaded.');
  if (dashboardError) throw new Error('Admin dashboard data could not be loaded. Apply the admin profile dashboard migration.');
  const overview = parseOverview(overviewData);
  const dashboard = parseDashboard(dashboardData);
  if (!overview || !dashboard) throw new Error('Admin dashboard response was invalid.');

  const activePercent = percent(dashboard.activeUsers7d, dashboard.totalUsers);
  const verifiedPercent = percent(dashboard.verifiedUsers, dashboard.totalUsers);
  const profilePercent = percent(dashboard.completedProfiles, dashboard.totalUsers);
  const maxSignupCount = Math.max(1, ...dashboard.signupsByDay.map((day) => day.count));

  const cards = [
    { label: 'Registered accounts', value: dashboard.totalUsers, note: 'All learner and admin accounts', icon: Users },
    { label: 'Active this week', value: dashboard.activeUsers7d, note: activePercent + '% signed in within 7 days', icon: UserCheck },
    { label: 'New this week', value: dashboard.newUsers7d, note: 'Accounts created in the last 7 days', icon: UserPlus },
    { label: 'AI requests · 24h', value: dashboard.aiRequests24h, note: 'Usage across signed-in learners', icon: Sparkles },
  ];

  return (
    <section className={styles.page}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.headingIcon}><ShieldCheck size={21} aria-hidden="true" /></div>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>NERDLYY · ADMIN</span>
            <h1>Platform command center</h1>
            <p>Account growth, learner health, AI usage and privileged operations in one place.</p>
          </div>
          <span className={styles.liveStamp}><span /> Live database snapshot</span>
        </header>

        <section className={styles.stats} aria-label="Platform activity">
          {cards.map(({ label, value, note, icon: Icon }) => (
            <article className={styles.card} key={label}>
              <span className={styles.cardIcon}><Icon size={18} aria-hidden="true" /></span>
              <span className={styles.cardLabel}>{label}</span>
              <strong>{numberFormat.format(value)}</strong>
              <span className={styles.cardNote}>{note}</span>
            </article>
          ))}
        </section>

        <section className={styles.dashboardGrid} aria-label="Account health and registration activity">
          <article className={styles.dashboardPanel}>
            <div className={styles.panelHeading}>
              <div><span className={styles.eyebrow}>ACCOUNT HEALTH</span><h2>Trust & profile coverage</h2></div>
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <div className={styles.healthMetric}>
              <div><span>Email verified</span><strong>{numberFormat.format(dashboard.verifiedUsers)} <small>/ {numberFormat.format(dashboard.totalUsers)}</small></strong></div>
              <div className={styles.progressTrack}><span style={{ width: verifiedPercent + '%' }} /></div>
              <small className={styles.metricFoot}>{verifiedPercent}% of accounts verified · {numberFormat.format(dashboard.unverifiedUsers)} need attention</small>
            </div>
            <div className={styles.healthMetric}>
              <div><span>Complete learner profiles</span><strong>{numberFormat.format(dashboard.completedProfiles)} <small>/ {numberFormat.format(dashboard.totalUsers)}</small></strong></div>
              <div className={styles.progressTrack}><span style={{ width: profilePercent + '%' }} /></div>
              <small className={styles.metricFoot}>{profilePercent}% have a name, learning level and language set</small>
            </div>
            <div className={styles.healthFooter}>
              <span><i className={styles.healthDot} /> {numberFormat.format(dashboard.profiledUsers)} profiles created</span>
              <span className={dashboard.suspendedUsers > 0 ? styles.warningText : ''}><ShieldAlert size={13} /> {numberFormat.format(dashboard.suspendedUsers)} suspended</span>
            </div>
          </article>

          <article className={styles.dashboardPanel}>
            <div className={styles.panelHeading}>
              <div><span className={styles.eyebrow}>ACQUISITION</span><h2>Sign-ups · last 7 days</h2></div>
              <UserPlus size={18} aria-hidden="true" />
            </div>
            <div className={styles.signupChart} role="img" aria-label={'Daily registrations over the last 7 days. Total ' + dashboard.newUsers7d + ' new users.'}>
              {dashboard.signupsByDay.map((day) => (
                <div className={styles.signupDay} key={day.date} title={day.date + ': ' + day.count + ' sign-ups'}>
                  <strong>{day.count}</strong>
                  <div className={styles.signupBarTrack}><span style={{ height: Math.max(4, (day.count / maxSignupCount) * 100) + '%' }} /></div>
                  <span>{day.day}</span>
                </div>
              ))}
            </div>
            <div className={styles.chartFooter}>
              <strong>{numberFormat.format(dashboard.newUsers7d)}</strong>
              <span>new accounts this week</span>
              <span className={styles.chartHint}><Activity size={13} /> {activePercent}% weekly active</span>
            </div>
          </article>
        </section>

        <section className={styles.quickActions} aria-label="Admin quick navigation">
          <div><span className={styles.eyebrow}>QUICK ACCESS</span><strong>Go straight to an operation</strong></div>
          <nav>
            <a href="#user-directory">Users <ArrowUpRight size={13} /></a>
            <a href="#student-feedback">Student feedback <ArrowUpRight size={13} /></a>
            <a href="#guest-ai-policy">AI controls <ArrowUpRight size={13} /></a>
            <a href="#admin-access">Admin access <ArrowUpRight size={13} /></a>
            <a href="#arena-moderation">Arena <ArrowUpRight size={13} /></a>
            <a href="/admin/connect">Connect moderation <ArrowUpRight size={13} /></a>
            <a href="/admin/test-yourself">Test Yourself bank <ArrowUpRight size={13} /></a>
            <a href="#admin-audit-log">Audit log <ArrowUpRight size={13} /></a>
          </nav>
        </section>

        <div className={styles.secondaryStats} aria-label="Learning platform totals">
          <div><BookOpen size={15} /><span>Classroom sessions</span><strong>{numberFormat.format(overview.sessions)}</strong></div>
          <div><Activity size={15} /><span>Lesson turns saved</span><strong>{numberFormat.format(overview.lessonTurns)}</strong></div>
          <div><CheckCircle2 size={15} /><span>Admin identities</span><strong>{numberFormat.format(overview.adminEmails.length)}</strong></div>
        </div>

        <FeedbackInbox />
        <AdminManagement currentAdminEmail={user.email ?? ''} currentUserId={user.id} />
        <p className={styles.updated}>Snapshot {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(dashboard.asOf))} UTC</p>
      </div>
    </section>
  );
}
