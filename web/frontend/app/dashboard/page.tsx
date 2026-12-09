import type { Metadata } from 'next';
import Link from 'next/link';
import { Avatar } from '@astryxdesign/core/Avatar';
import { ButtonLink } from '../../src/components/ui/Button';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { redirect } from 'next/navigation';
import { ArrowRight, CalendarDays, ChevronRight } from 'lucide-react';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { SignOutButton } from '../../src/features/dashboard/components/SignOutButton';
import { LearningHomePulse } from '../../src/features/dashboard/components/LearningHomePulse';
import { AuthoritativeLearningOverview } from '../../src/features/profile/components/AuthoritativeLearningOverview';
import { FocusDashboardCard } from '../../src/features/focus/FocusDashboardCard';
import { ThemeToggle } from '../../src/components/layout/ThemeToggle';
import styles from './dashboard.module.css';

export const metadata: Metadata = { title: 'Learning dashboard' };
export const dynamic = 'force-dynamic';

type RecentTurn = {
  turn_id: string;
  session_id: string;
  response: { response?: { text?: string }; teaching?: { intent?: string } };
  created_at: string;
};
type LearningProgress = {
  feature: 'python_track' | 'practice_labs';
  item_id: string;
  status: 'started' | 'completed';
  best_score: number;
  updated_at: string;
};
type LearningPath = {
  id: string;
  title: string;
  goal: string;
  category: string;
  status: string;
  progress_percent: number;
  total_study_seconds: number;
  last_active_at: string | null;
  updated_at: string;
};
type TestSession = {
  id: string;
  mode: string;
  status: string;
  score: number | null;
  max_score: number;
  correct_count: number | null;
  total_count: number;
  created_at: string;
  submitted_at: string | null;
};

const SUBJECTS = [
  { href: '/physics', name: 'Physics' },
  { href: '/maths', name: 'Mathematics' },
  { href: '/computer-science', name: 'Computer science' },
];

function shortDate(value: string | null | undefined) {
  if (!value) return 'Not yet';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
}

function timeAgo(value: string) {
  const delta = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

function cleanIntent(value: string | undefined) {
  return value?.replaceAll('-', ' ').replace(/\s+/gu, ' ').trim() || 'Classroom conversation';
}

function scorePercent(test: TestSession) {
  return Math.round((Number(test.score ?? 0) / Math.max(1, Number(test.max_score))) * 100);
}

export default async function Page() {
  if (!getSupabasePublicEnv()) {
    return (
      <section className={styles.setup}>
        <div className={styles.setupCard}>
          <h1>Dashboard unavailable</h1>
          <p>Accounts are not configured on this deployment, so saved lessons and progress cannot be loaded.</p>
          <Link href="/">Back to Nerdlyy <ArrowRight size={16} /></Link>
        </div>
      </section>
    );
  }

  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect('/signin?next=/dashboard');

  const db = auth;
  const [sessionsQuery, turnsQuery, recentQuery, profileQuery, adminQuery, progressQuery, pathsQuery, testsQuery] = await Promise.all([
    db.from('nerdlyy_sessions').select('session_id,status,updated_at').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id),
    db.from('nerdlyy_turns').select('turn_id', { count: 'exact', head: true }).eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id),
    db.from('nerdlyy_turns').select('turn_id,session_id,response,created_at').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
    db.from('nerdlyy_profiles').select('display_name,grade_level,avatar_url').eq('user_id', user.id).maybeSingle(),
    db.rpc('is_nerdlyy_admin'),
    db.from('nerdlyy_learning_progress').select('feature,item_id,status,best_score,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(200),
    db.from('nerdlyy_learning_paths').select('id,title,goal,category,status,progress_percent,total_study_seconds,last_active_at,updated_at').eq('user_id', user.id).neq('status', 'archived').order('updated_at', { ascending: false }).limit(4),
    db.from('nerdlyy_test_sessions').select('id,mode,status,score,max_score,correct_count,total_count,created_at,submitted_at', { count: 'exact' }).eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
  ]);

  // The optional learning modules may not exist until their migrations are applied.
  // Their absence should not take down the core account dashboard.
  if (sessionsQuery.error || turnsQuery.error || recentQuery.error || profileQuery.error) {
    throw new Error('Learning history could not be loaded.');
  }

  const sessions = sessionsQuery.data ?? [];
  const recent = (recentQuery.data ?? []) as RecentTurn[];
  const progress = (progressQuery.error ? [] : progressQuery.data ?? []) as LearningProgress[];
  const paths = (pathsQuery.error ? [] : pathsQuery.data ?? []) as LearningPath[];
  const tests = (testsQuery.error ? [] : testsQuery.data ?? []) as TestSession[];
  const completedPython = progress.filter((item) => item.feature === 'python_track' && item.status === 'completed').length;
  const completedLabs = progress.filter((item) => item.feature === 'practice_labs' && item.status === 'completed').length;
  const submittedTests = tests.filter((item) => item.status === 'submitted');
  const averageScore = submittedTests.length
    ? Math.round(submittedTests.reduce((sum, item) => sum + scorePercent(item), 0) / submittedTests.length)
    : null;
  const activeSessions = sessions.filter((item) => item.status === 'active').length;
  const shortName = profileQuery.data?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Learner';
  const firstName = shortName.trim().split(/\s+/u)[0] || 'Learner';
  const avatarUrl = profileQuery.data?.avatar_url || (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null);
  const activePath = paths.find((path) => path.status === 'active' || path.status === 'assessment') ?? paths[0];
  const nextStepHref = activePath ? `/paths/${activePath.id}` : '/paths';
  const nextStepTitle = pathsQuery.error ? 'Learning paths unavailable' : activePath ? activePath.title : 'Create a learning path';
  const nextStepCopy = pathsQuery.error
    ? 'Saved learning paths could not be loaded. Open the paths page to try again.'
    : activePath
      ? activePath.status === 'assessment' ? 'Finish the starting assessment so Teacher can build your roadmap.' : `${activePath.progress_percent}% complete.`
      : 'Set a goal to create a learning path.';
  const admin = adminQuery.data === true;

  return (
    <div className={styles.dashboard}>
      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><span>Workspace</span><ChevronRight size={14} /><strong>Overview</strong></div>
          <div className={styles.topActions}>
            <span className={styles.today}><CalendarDays size={15} />{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</span>
            <ThemeToggle />
            <Link href="/profile" className={styles.topAvatar} aria-label="Open profile"><Avatar src={avatarUrl || undefined} name={shortName} size={32} tooltip={false} /></Link>
            <SignOutButton />
          </div>
        </header>

        <section className={styles.intro}>
          <h1>Welcome back, {firstName}</h1>
          <div className={styles.introActions}>
            <ButtonLink to="/classroom" variant="primary" size="lg" icon={<ArrowRight size={16} />} className={styles.primaryAction}>Enter Teacher classroom</ButtonLink>
            <ButtonLink to="/subjects" variant="secondary" size="lg" className={styles.secondaryAction}>Explore subjects</ButtonLink>
          </div>
        </section>

        <section className={styles.stats} aria-label="Your learning at a glance">
          <div className={styles.stat}><span>Teacher lesson turns</span><strong>{turnsQuery.count ?? 0}</strong></div>
          <div className={styles.stat}><span>Classroom sessions</span><strong>{sessions.length}</strong>{activeSessions > 0 && <span className={styles.activeSessions} aria-label={`${activeSessions} active classroom sessions`}><span aria-hidden="true" />{activeSessions} active</span>}</div>
          <div className={styles.stat}><span>Synced Python progress</span><strong>{progressQuery.error ? '—' : completedPython}</strong>{progressQuery.error && <small>Progress unavailable</small>}</div>
          <div className={styles.stat}><span>Synced lab claims</span><strong>{progressQuery.error ? '—' : completedLabs}</strong>{progressQuery.error && <small>Progress unavailable</small>}</div>
        </section>
        <p className={styles.empty}>Synced Python and lab figures are learner-reported progress. Verified rewards, mastery and rankings use the account-backed records below.</p>

        <LearningHomePulse testAttempts={testsQuery.error ? null : testsQuery.count ?? tests.length} />
        <AuthoritativeLearningOverview />
        <FocusDashboardCard />

        <div className={styles.contentGrid}>
          <div className={styles.primaryColumn}>
            <section className={styles.block}>
              <h2>Continue</h2>
              <Link href={nextStepHref} className={styles.nextCard}>
                <span className={styles.nextCopy}><strong>{nextStepTitle}</strong><span>{nextStepCopy}</span></span>
                <ArrowRight size={18} aria-hidden="true" />
                {activePath && <ProgressBar className={styles.progress} value={Math.max(0, Math.min(100, activePath.progress_percent))} label="Learning path progress" isLabelHidden />}
              </Link>
            </section>

            <section className={styles.block}>
              <div className={styles.blockHeading}><h2>Recent lessons</h2><Link href="/classroom" className={styles.textLink}>Open classroom <ArrowRight size={14} /></Link></div>
              {recent.length ? (
                <ul className={styles.activityList}>
                  {recent.map((turn) => {
                    const text = turn.response?.response?.text || 'No preview saved.';
                    return (
                      <li className={styles.activityItem} key={turn.turn_id}>
                        <span className={styles.activityCopy}>
                          <strong>{cleanIntent(turn.response?.teaching?.intent)}</strong>
                          <span>{text.length > 130 ? `${text.slice(0, 130)}…` : text}</span>
                          <small>{timeAgo(turn.created_at)}</small>
                        </span>
                        <Link href={`/classroom?session=${encodeURIComponent(turn.session_id)}`} className={styles.textLink}>Continue</Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className={styles.empty}>No lessons yet. <Link href="/classroom">Open the classroom</Link> and ask Teacher a question.</p>
              )}
            </section>

            <section className={styles.block}>
              <div className={styles.blockHeading}><h2>Subjects</h2><Link href="/subjects" className={styles.textLink}>All subjects <ArrowRight size={14} /></Link></div>
              <div className={styles.subjectGrid}>
                {SUBJECTS.map((subject) => <Link href={subject.href} className={styles.subjectLink} key={subject.href}>{subject.name}<ArrowRight size={16} aria-hidden="true" /></Link>)}
              </div>
            </section>
          </div>

          <aside className={styles.secondaryColumn}>
            <section className={styles.panel}>
              <h2>Tests</h2>
              <div className={styles.testStats}>
                <span><strong>{testsQuery.error ? '—' : submittedTests.length}</strong><small>Submitted</small></span>
                <span><strong>{testsQuery.error || averageScore === null ? '—' : `${averageScore}%`}</strong><small>Average score</small></span>
              </div>
              {testsQuery.error ? (
                <p className={styles.empty}>Test history could not be loaded.</p>
              ) : tests[0] && (
                <p className={styles.lastTest}>
                  Latest: {tests[0].status === 'submitted' ? `${scorePercent(tests[0])}%, ${tests[0].mode} test` : 'in progress'} · {shortDate(tests[0].created_at)}
                </p>
              )}
              <Link href="/test-yourself" className={styles.panelAction}>Start a test <ArrowRight size={15} /></Link>
            </section>

            <section className={styles.panel}>
              <h2>Learning paths</h2>
              {pathsQuery.error ? (
                <p className={styles.empty}>Learning paths could not be loaded.</p>
              ) : paths.length ? (
                <ul className={styles.pathList}>
                  {paths.slice(0, 3).map((path) => (
                    <li key={path.id}>
                      <Link href={`/paths/${path.id}`} className={styles.pathRow}>
                        <span className={styles.pathRowCopy}><strong>{path.title}</strong><small>{path.status === 'assessment' ? 'Assessment needed' : path.status === 'completed' ? 'Completed' : `${path.progress_percent}% complete`}</small></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>No learning path yet.</p>
              )}
              <Link href="/paths" className={styles.panelAction}>{paths.length ? 'Manage paths' : 'Create a path'} <ArrowRight size={15} /></Link>
            </section>

            <nav className={styles.footerLinks} aria-label="More">
              <Link href="/achievements">Achievements</Link>
              <Link href="/friends">Friends &amp; Challenges</Link>
              <Link href="/profile">Profile</Link>
              {admin && <Link href="/admin">Admin</Link>}
            </nav>
          </aside>
        </div>
      </div>
    </div>
  );
}
