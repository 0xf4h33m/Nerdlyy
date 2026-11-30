import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowDownRight, ArrowRight, Atom, BookOpen, BrainCircuit,
  CalendarDays, ChevronRight, Code2, Compass,
  Flame, GraduationCap, LayoutDashboard, ListChecks, MessageSquareText,
  Route, Settings2, ShieldCheck, Sparkles, Swords, Target, Trophy,
} from 'lucide-react';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';
import { SignOutButton } from '../../src/features/dashboard/components/SignOutButton';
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

export default async function Page() {
  if (!getSupabasePublicEnv()) {
    return <section className={styles.setup}><div className={styles.setupCard}><Sparkles /><span className={styles.eyebrow}>NERDLYY ACCOUNT</span><h1>Your learning space is almost ready.</h1><p>Connect the Supabase project to unlock saved lessons, progress and your personal dashboard.</p><Link href="/">Back to Nerdlyy <ArrowRight size={16} /></Link></div></section>;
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
    db.from('nerdlyy_test_sessions').select('id,mode,status,score,max_score,correct_count,total_count,created_at,submitted_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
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
    ? Math.round(submittedTests.reduce((sum, item) => sum + (Number(item.score ?? 0) / Math.max(1, Number(item.max_score))) * 100, 0) / submittedTests.length)
    : null;
  const activeSessions = sessions.filter((item) => item.status === 'active').length;
  const shortName = profileQuery.data?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Learner';
  const firstName = shortName.trim().split(/\s+/u)[0] || 'Learner';
  const avatarUrl = profileQuery.data?.avatar_url || (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null);
  const activePath = paths.find((path) => path.status === 'active' || path.status === 'assessment') ?? paths[0];
  const nextStepHref = activePath ? `/paths/${activePath.id}` : '/paths';
  const nextStepTitle = activePath ? activePath.title : 'Build a learning plan';
  const nextStepCopy = activePath
    ? activePath.status === 'assessment' ? 'Finish your starting-point assessment and let NOVA shape the roadmap.' : `${activePath.progress_percent}% complete · pick up your personalised roadmap.`
    : 'Turn a goal into a clear, adaptive roadmap with NOVA.';
  const admin = adminQuery.data === true;

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar} aria-label="Dashboard navigation">
        <Link href="/" className={styles.brand}><span className={styles.brandMark}><Sparkles size={19} /></span><span>Nerdlyy<span className={styles.brandDot}>.</span></span></Link>
        <span className={styles.sideLabel}>WORKSPACE</span>
        <nav className={styles.sideNav}>
          <Link href="/dashboard" className={`${styles.sideLink} ${styles.sideLinkActive}`}><LayoutDashboard size={17} />Overview</Link>
          <Link href="/classroom" className={styles.sideLink}><BrainCircuit size={17} />NOVA classroom<span className={styles.navArrow}>↗</span></Link>
          <Link href="/paths" className={styles.sideLink}><Route size={17} />Learning paths</Link>
          <Link href="/test-yourself" className={styles.sideLink}><ListChecks size={17} />Test yourself</Link>
        </nav>
        <span className={styles.sideLabel}>EXPLORE</span>
        <nav className={styles.sideNav}>
          <Link href="/physics" className={styles.sideLink}><Atom size={17} />Physics</Link>
          <Link href="/maths" className={styles.sideLink}><Target size={17} />Mathematics</Link>
          <Link href="/computer" className={styles.sideLink}><Code2 size={17} />Computer science</Link>
          <Link href="/arena" className={styles.sideLink}><Swords size={17} />Arena</Link>
          <Link href="/connect" className={styles.sideLink}><MessageSquareText size={17} />Connect</Link>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarTip}><span><Sparkles size={15} />A small reminder</span><p>Consistency beats cramming. One focused session today is progress.</p></div>
          <Link href="/profile" className={styles.accountLink}><span className={styles.avatar} role={avatarUrl ? 'img' : undefined} aria-label={avatarUrl ? `${shortName} profile picture` : undefined}>{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" /> : firstName.slice(0, 1).toUpperCase()}</span><span className={styles.accountCopy}><strong>{shortName}</strong><small>{profileQuery.data?.grade_level || 'Your account'}</small></span><Settings2 size={16} /></Link>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><span>Workspace</span><ChevronRight size={14} /><strong>Overview</strong></div>
          <div className={styles.topActions}><span className={styles.today}><CalendarDays size={15} />{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</span><ThemeToggle /><Link href="/profile" className={styles.topAvatar} aria-label="Open profile">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" /> : firstName.slice(0, 1).toUpperCase()}</Link><SignOutButton /></div>
        </header>

        <section className={styles.welcome}>
          <div className={styles.welcomeText}><span className={styles.eyebrow}>YOUR LEARNING, IN MOTION</span><h1>Good to see you, {firstName}<span>.</span></h1><p>Pick up a thread, test what you know, or make room for a new idea.</p><div className={styles.welcomeActions}><Link href="/classroom" className={styles.primaryAction}><BrainCircuit size={17} />Enter NOVA classroom <ArrowRight size={16} /></Link><Link href="/subjects" className={styles.secondaryAction}>Explore subjects</Link></div></div>
          <div className={styles.welcomeArt} aria-hidden="true"><div className={`${styles.orbit} ${styles.orbitOne}`} /><div className={`${styles.orbit} ${styles.orbitTwo}`} /><div className={styles.artCore}><Sparkles size={38} strokeWidth={1.4} /></div><span className={styles.artTag}>THINK · BUILD · GROW</span><span className={`${styles.artNode} ${styles.artNodeOne}`}><Atom size={17} /></span><span className={`${styles.artNode} ${styles.artNodeTwo}`}><Code2 size={16} /></span><span className={`${styles.artNode} ${styles.artNodeThree}`}><BookOpen size={16} /></span></div>
        </section>

        <section className={styles.metricGrid} aria-label="Your learning at a glance">
          <article className={styles.metricCard}><span className={`${styles.metricIcon} ${styles.blueIcon}`}><MessageSquareText size={18} /></span><span className={styles.metricLabel}>NOVA lesson turns</span><strong>{turnsQuery.count ?? 0}</strong><small>Questions and explanations saved</small></article>
          <article className={styles.metricCard}><span className={`${styles.metricIcon} ${styles.orangeIcon}`}><BookOpen size={18} /></span><span className={styles.metricLabel}>Classroom sessions</span><strong>{sessions.length}</strong><small>{activeSessions ? `${activeSessions} active right now` : 'Your learning conversations'}</small></article>
          <article className={styles.metricCard}><span className={`${styles.metricIcon} ${styles.greenIcon}`}><Code2 size={18} /></span><span className={styles.metricLabel}>Python lessons</span><strong>{completedPython}</strong><small>Completed concept checks</small></article>
          <article className={styles.metricCard}><span className={`${styles.metricIcon} ${styles.purpleIcon}`}><ListChecks size={18} /></span><span className={styles.metricLabel}>Practice labs</span><strong>{completedLabs}</strong><small>Recorded completions</small></article>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.primaryColumn}>
            <section className={styles.sectionBlock}>
              <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>KEEP YOUR MOMENTUM</span><h2>Your next move</h2></div><span className={styles.sectionIndex}>01 / CONTINUE</span></div>
              <Link href={nextStepHref} className={styles.nextCard}>
                <span className={styles.nextIcon}><Route size={21} /></span><span className={styles.nextCopy}><small>{activePath ? 'YOUR LEARNING PATH' : 'PERSONALISED LEARNING'}</small><strong>{nextStepTitle}</strong><span>{nextStepCopy}</span></span><span className={styles.nextGo}><ArrowRight size={18} /></span>
                {activePath && <span className={styles.pathProgress}><i style={{ width: `${Math.max(0, Math.min(100, activePath.progress_percent))}%` }} /></span>}
              </Link>
            </section>

            <section className={styles.sectionBlock}>
              <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>YOUR LEARNING HISTORY</span><h2>Recently explored</h2></div><Link href="/classroom" className={styles.textLink}>All lessons <ArrowRight size={14} /></Link></div>
              {recent.length ? <div className={styles.activityList}>{recent.map((turn) => {
                const text = turn.response?.response?.text || 'Your explanation is saved and ready to revisit.';
                return <article className={styles.activityItem} key={turn.turn_id}><span className={styles.activityIcon}><BookOpen size={17} /></span><span className={styles.activityCopy}><strong>{cleanIntent(turn.response?.teaching?.intent)}</strong><span>{text.length > 130 ? `${text.slice(0, 130)}…` : text}</span><small>{timeAgo(turn.created_at)} · Classroom</small></span><Link href={`/classroom?session=${encodeURIComponent(turn.session_id)}`} className={styles.activityOpen} aria-label="Continue this lesson"><ArrowDownRight size={17} /></Link></article>;
              })}</div> : <div className={styles.emptyActivity}><span><BrainCircuit size={22} /></span><div><strong>Your first conversation starts here.</strong><p>Ask NOVA to unpack a difficult idea or walk through a worked example.</p></div><Link href="/classroom">Start learning <ArrowRight size={15} /></Link></div>}
            </section>

            <section className={styles.sectionBlock}>
              <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>BUILD YOUR SKILLS</span><h2>Choose a direction</h2></div><Link href="/subjects" className={styles.textLink}>All subjects <ArrowRight size={14} /></Link></div>
              <div className={styles.subjectGrid}>
                <Link href="/physics" className={styles.subjectCard}><span className={`${styles.subjectIcon} ${styles.physicsIcon}`}><Atom size={21} /></span><span><strong>Physics</strong><small>Understand the rules behind reality</small></span><ArrowRight size={16} /></Link>
                <Link href="/maths" className={styles.subjectCard}><span className={`${styles.subjectIcon} ${styles.mathIcon}`}><Target size={21} /></span><span><strong>Mathematics</strong><small>Make complex ideas make sense</small></span><ArrowRight size={16} /></Link>
                <Link href="/computer" className={styles.subjectCard}><span className={`${styles.subjectIcon} ${styles.computerIcon}`}><Code2 size={21} /></span><span><strong>Computer science</strong><small>Learn by writing and running code</small></span><ArrowRight size={16} /></Link>
              </div>
            </section>
          </div>

          <aside className={styles.secondaryColumn}>
            <section className={styles.sidePanel}>
              <div className={styles.panelHeading}><div><span className={styles.eyebrow}>CHECK YOUR UNDERSTANDING</span><h2>Test yourself</h2></div><span className={styles.panelIcon}><Target size={18} /></span></div>
              <p>Turn what you studied into something you can actually recall.</p>
              <div className={styles.testStats}><span><strong>{submittedTests.length}</strong><small>Tests submitted</small></span><span><strong>{averageScore === null ? '—' : `${averageScore}%`}</strong><small>Average score</small></span></div>
              {tests[0] && <div className={styles.lastTest}><span>Latest attempt</span><strong>{tests[0].status === 'submitted' ? `${Math.round((Number(tests[0].score ?? 0) / Math.max(1, Number(tests[0].max_score))) * 100)}% · ${tests[0].mode} test` : 'Test in progress'}</strong><small>{shortDate(tests[0].created_at)}</small></div>}
              <Link href="/test-yourself" className={styles.panelAction}>Start an assessment <ArrowRight size={15} /></Link>
            </section>

            <section className={styles.sidePanel}>
              <div className={styles.panelHeading}><div><span className={styles.eyebrow}>YOUR PLANS</span><h2>Learning paths</h2></div><span className={styles.panelIcon}><Compass size={18} /></span></div>
              {paths.length ? <div className={styles.pathList}>{paths.slice(0, 3).map((path) => <Link href={`/paths/${path.id}`} className={styles.pathRow} key={path.id}><span className={styles.pathRowCopy}><strong>{path.title}</strong><small>{path.status === 'assessment' ? 'Assessment needed' : path.status === 'completed' ? 'Completed' : `${path.progress_percent}% complete`}</small></span><span className={styles.pathPercent}>{path.progress_percent}%</span></Link>)}</div> : <p className={styles.noPath}>No active plan yet. Set a goal and NOVA will map out the steps.</p>}
              <Link href="/paths" className={styles.panelAction}>{paths.length ? 'Manage your paths' : 'Create your first path'} <ArrowRight size={15} /></Link>
            </section>

            <section className={styles.focusCard}><span className={styles.focusSpark}><Flame size={18} /></span><span className={styles.eyebrow}>A GOOD STUDY SESSION</span><h2>Small steps add up.</h2><p>Choose one idea. Work through it. Then explain it in your own words.</p><Link href="/classroom">Make today count <ArrowRight size={15} /></Link></section>

            <div className={styles.footerLinks}><Link href="/achievements"><Trophy size={15} />Achievements</Link><Link href="/profile"><GraduationCap size={15} />Your profile</Link>{admin && <Link href="/admin"><ShieldCheck size={15} />Admin workspace</Link>}</div>
          </aside>
        </div>
        <footer className={styles.dashboardFooter}><span>NERDLYY LEARNING SPACE</span><span>Keep asking better questions.</span></footer>
      </div>
    </div>
  );
}
