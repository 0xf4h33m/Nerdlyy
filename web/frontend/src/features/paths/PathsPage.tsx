'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { Activity, ArrowLeft, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, LoaderCircle, Pause, Play, Plus, Route, Send, Sparkles, Target, Trophy } from 'lucide-react';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { brandAssets } from '../../assets/assetRegistry';
import { motionFeatureAssets } from '../../assets/generated/feature-assets/motionAssets.generated';
import { MotionAsset } from '../../components/motion/MotionAsset';
import styles from './PathsPage.module.css';

type PathItem = {
  id: string; title: string; goal: string; category: string; status: string; progress_percent: number;
  roadmap_version: number; state_version: number; checkpoint?: Record<string, unknown>; target_level: string; weekly_minutes: number; pace: string;
  total_study_seconds: number; last_active_at?: string | null; created_at: string;
};
type AssessmentQuestion = { id: string; prompt: string; type: 'choice' | 'short'; options: string[] };
type Milestone = { id: string; title: string; objectives: string[]; prerequisites: string[]; chapters?: { id:string; title:string; topics:string[] }[]; topics: string[]; exercises: string[]; assessmentCriteria: string[]; estimatedMinutes: number; completionConditions: string[] };
type Phase = { id: string; title: string; description: string; milestones: Milestone[] };
type Roadmap = { title: string; summary: string; estimatedWeeks: number; phases: Phase[] };
type FullPath = PathItem & {
  assessment: { questions?: AssessmentQuestion[]; prerequisites?: string[] };
  roadmap: Roadmap;
  learner_state: Record<string, unknown>;
  brain_session_id: string;
  session_summary: string;
};

const requestJson = async (url: string, init?: RequestInit) => {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) }, cache: 'no-store' });
  const body = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Something went wrong. Please try again.');
  return body;
};
const minutes = (seconds: number) => Math.floor(Math.max(0, seconds) / 60);
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No target date';

export function PathsPage() {
  const params = useParams<{ pathId?: string }>();
  const pathId = typeof params?.pathId === 'string' ? params.pathId : '';
  const router = useRouter();
  const [paths, setPaths] = useState<PathItem[]>([]);
  const [path, setPath] = useState<FullPath | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [goal, setGoal] = useState('');
  const [category, setCategory] = useState('custom');
  const [level, setLevel] = useState('unknown');
  const [targetLevel, setTargetLevel] = useState('proficient');
  const [weeklyMinutes, setWeeklyMinutes] = useState(300);
  const [targetDate, setTargetDate] = useState('');
  const [pace, setPace] = useState('steady');
  const [requirements, setRequirements] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [chat, setChat] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [message, setMessage] = useState('');
  const [evidence, setEvidence] = useState('');
  const [activeMilestone, setActiveMilestone] = useState<Milestone | null>(null);
  const [masteryBusy, setMasteryBusy] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState('');
  const [targetDraft, setTargetDraft] = useState('proficient');
  const [weeklyDraft, setWeeklyDraft] = useState(300);
  const [paceDraft, setPaceDraft] = useState('steady');
  const [revising, setRevising] = useState(false);
  const [goalCompletionOpen, setGoalCompletionOpen] = useState(false);
  const [goalEvidence, setGoalEvidence] = useState('');
  const [goalCompletionBusy, setGoalCompletionBusy] = useState(false);
  const loadedPathId = useRef<string | null>(null);

  const loadList = useCallback(async () => {
    const data = await requestJson('/api/paths');
    setPaths(Array.isArray(data.paths) ? data.paths as PathItem[] : []);
  }, []);
  const loadPath = useCallback(async () => {
    if (!pathId) return;
    const data = await requestJson('/api/paths/' + pathId);
    const next = data.path as FullPath;
    setPath(next);
    if (loadedPathId.current !== pathId) {
      setAnswers({});
      loadedPathId.current = pathId;
    }
    if (Array.isArray(data.messages)) {
      setChat((data.messages as { role: 'user' | 'assistant'; content: string }[]).map((item) => ({ role: item.role, content: item.content })));
    }
  }, [pathId]);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (pathId) await loadPath();
        else await loadList();
      } catch (cause) {
        if (live) setError(cause instanceof Error ? cause.message : 'Could not load learning paths.');
      } finally { if (live) { setLoadedKey(pathId || 'list'); setLoading(false); } }
    })();
    return () => { live = false; };
  }, [pathId, loadList, loadPath]);

  useEffect(() => {
    if (!creating) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) setCreating(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [creating, submitting]);

  useEffect(() => {
    if (!pathId) return;
    const client = createSupabaseBrowserClient();
    const channel = client.channel('learning-path:' + pathId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'nerdlyy_learning_paths', filter: 'id=eq.' + pathId }, () => { void loadPath(); })
      .subscribe();
    const refresh = () => { if (document.visibilityState === 'visible') void loadPath(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); void client.removeChannel(channel); };
  }, [pathId, loadPath]);

  const allMilestones = useMemo(() => path?.roadmap?.phases?.flatMap((phase) => phase.milestones || []) || [], [path]);
  const mastered = useMemo(() => {
    const ids = path?.learner_state?.masteredMilestoneIds;
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  }, [path]);
  const streak = Number(path?.learner_state?.streakDays || 0);
  const activePathCount = paths.filter((item) => item.status === 'active').length;
  const completedPathCount = paths.filter((item) => item.status === 'completed').length;
  const totalLearningMinutes = minutes(paths.reduce((sum, item) => sum + item.total_study_seconds, 0));
  const overallProgress = paths.length ? Math.round(paths.reduce((sum, item) => sum + item.progress_percent, 0) / paths.length) : 0;

  const createPath = async (event: React.FormEvent) => {
    event.preventDefault();
    if (goal.trim().length < 10) {
      setError('Please describe a learning goal in at least 10 characters so Teacher can prepare a useful assessment.');
      return;
    }
    setSubmitting(true); setError('');
    try {
      const data = await requestJson('/api/paths', { method: 'POST', body: JSON.stringify({ goal, category, currentLevel: level, targetLevel, weeklyMinutes, targetDate, pace, requirements }) });
      router.push('/paths/' + (data.path as { id: string }).id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create your learning path.'); }
    finally { setSubmitting(false); }
  };

  const submitAssessment = async () => {
    if (!path) return;
    setSubmitting(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id + '/assessment', { method: 'POST', body: JSON.stringify({ answers }) });
      setPath(data.path as FullPath);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Assessment could not be submitted.'); }
    finally { setSubmitting(false); }
  };

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!path || !message.trim() || submitting) return;
    const text = message.trim(); setMessage(''); setSubmitting(true); setError('');
    setChat((current) => [...current, { role: 'user', content: text }]);
    try {
      const data = await requestJson('/api/paths/' + path.id + '/tutor', { method: 'POST', body: JSON.stringify({ message: text, requestId: crypto.randomUUID() }) });
      if (data.path) setPath((current) => current ? { ...current, ...(data.path as FullPath) } : current);
      await loadPath();
    } catch (cause) {
      setChat((current) => current.filter((item, index) => !(index === current.length - 1 && item.role === 'user' && item.content === text)));
      setMessage(text);
      setError(cause instanceof Error ? cause.message : 'Teacher could not respond.');
    } finally { setSubmitting(false); }
  };

  const changeStatus = async () => {
    if (!path) return;
    setSubmitting(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id, { method: 'PATCH', body: JSON.stringify({ status: path.status === 'paused' ? 'active' : 'paused', stateVersion: path.state_version }) });
      setPath(data.path as FullPath);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update this path.'); await loadPath(); }
    finally { setSubmitting(false); }
  };

  const saveGoal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!path) return;
    setSubmitting(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id, { method: 'PATCH', body: JSON.stringify({ goal: goalDraft, targetLevel: targetDraft, weeklyMinutes: weeklyDraft, pace: paceDraft, stateVersion: path.state_version }) });
      setPath(data.path as FullPath); setEditingGoal(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update your goal.'); await loadPath(); }
    finally { setSubmitting(false); }
  };

  const reviseRoadmap = async () => {
    if (!path || revising) return;
    setRevising(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id + '/revise', { method: 'POST', body: JSON.stringify({ instructions: 'Adapt the remaining roadmap to my verified progress and current weak concepts. Preserve all mastered milestone evidence.' }) });
      setPath(data.path as FullPath);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not revise the roadmap.'); await loadPath(); }
    finally { setRevising(false); }
  };

  const verifyGoalCompletion = async () => {
    if (!path || goalEvidence.trim().length < 20) return;
    setGoalCompletionBusy(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id + '/complete', { method: 'POST', body: JSON.stringify({ evidence: goalEvidence }) });
      if (data.passed === true && data.path) {
        setPath(data.path as FullPath);
        setGoalCompletionOpen(false);
        setGoalEvidence('');
      } else {
        setChat((current) => [...current, { role: 'assistant', content: String(data.feedback || 'Teacher needs stronger evidence before verifying the goal.') }]);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Final goal verification failed.'); }
    finally { setGoalCompletionBusy(false); }
  };

  const verifyMastery = async () => {
    if (!path || !activeMilestone || evidence.trim().length < 20) return;
    setMasteryBusy(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id + '/mastery', { method: 'POST', body: JSON.stringify({ milestoneId: activeMilestone.id, evidence }) });
      setChat((current) => [...current, { role: 'assistant', content: String(data.feedback || 'Your evidence has been reviewed.') }]);
      if (data.path) setPath(data.path as FullPath);
      if (data.passed === true) {
        setEvidence('');
        setActiveMilestone(null);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Mastery could not be verified.'); }
    finally { setMasteryBusy(false); }
  };

  if (loading || loadedKey !== (pathId || 'list')) return <section className={styles.page}><div className={styles.loading}><LoaderCircle className={styles.spin} /> Loading your learning space…</div></section>;

  if (pathId && path) {
    const questions = path.assessment?.questions || [];
    return <section className={styles.page}>
      <div className={styles.topline}><Link href="/paths"><ArrowLeft size={16} /> All paths</Link><span>NERDLYY PATHS</span></div>
      <header className={styles.pathHero}>
        <div><span className={styles.eyebrow}><Route size={14} /> LEARNING PATH</span><h1>{path.title}</h1><p>{path.goal}</p></div>
        {path.status === 'completed' && <span className={styles.completedBadge}><Trophy size={15} /> Goal verified</span>}
        {path.status !== 'assessment' && path.status !== 'completed' && <div className={styles.pathActions}><button className={styles.secondaryButton} onClick={() => { setGoalDraft(path.goal); setTargetDraft(path.target_level); setWeeklyDraft(path.weekly_minutes); setPaceDraft(path.pace); setEditingGoal(true); }}>Edit goal</button><button className={styles.secondaryButton} onClick={reviseRoadmap} disabled={revising}>{revising ? <LoaderCircle className={styles.spin} /> : <Sparkles size={15} />} Revise roadmap</button><button className={styles.secondaryButton} onClick={changeStatus} disabled={submitting}>{path.status === 'paused' ? <Play size={15} /> : <Pause size={15} />}{path.status === 'paused' ? 'Resume path' : 'Pause path'}</button></div>}
      </header>
      {error && <div className={styles.error}>{error}</div>}
      {editingGoal && <form className={styles.editGoal} onSubmit={saveGoal}><div className={styles.sectionHeader}><strong>Update your learning goal</strong><button type="button" className={styles.closeButton} onClick={() => setEditingGoal(false)}>×</button></div><label className={styles.field}>Goal<textarea rows={3} value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} minLength={10} maxLength={2000} /></label><div className={styles.formGrid}><label className={styles.field}>Target proficiency<input value={targetDraft} onChange={(e) => setTargetDraft(e.target.value)} maxLength={80} /></label><label className={styles.field}>Weekly minutes<input type="number" min={30} max={3000} value={weeklyDraft} onChange={(e) => setWeeklyDraft(Number(e.target.value))} /></label><label className={styles.field}>Pace<select value={paceDraft} onChange={(e) => setPaceDraft(e.target.value)}><option value="relaxed">Relaxed</option><option value="steady">Steady</option><option value="intensive">Intensive</option></select></label></div><button className={styles.primaryButton} disabled={submitting}>Save goal changes</button></form>}
      {path.status === 'assessment' ? <section className={styles.assessmentCard}>
        <div className={styles.sectionIcon}><Target /></div><span className={styles.eyebrow}>STARTING POINT CHECK</span><h2>Let's find your current level</h2><p>Teacher prepared these questions around your goal. Answer honestly; this is diagnostic, not a graded exam.</p>
        <div className={styles.questionList}>{questions.map((question, index) => <div className={styles.question} key={question.id}><strong>{index + 1}. {question.prompt}</strong>{question.type === 'choice' ? <div className={styles.options}>{question.options.map((option) => <label key={option}><input type="radio" name={question.id} checked={answers[question.id] === option} onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))} /><span>{option}</span></label>)}</div> : <textarea value={answers[question.id] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} placeholder="Explain what you know…" rows={3} />}</div>)}</div>
        <button className={styles.primaryButton} onClick={submitAssessment} disabled={submitting || questions.some((q) => !(answers[q.id] || '').trim())}>{submitting ? <LoaderCircle className={styles.spin} /> : <Sparkles size={16} />} Generate my roadmap</button>
      </section> : <>
        <section className={styles.progressCard}>
          <div><span className={styles.eyebrow}>YOUR PROGRESS</span><strong>{path.progress_percent}%</strong><small>{mastered.length} of {allMilestones.length} milestones verified</small></div>
          <div className={styles.progressTrack}><span style={{ width: path.progress_percent + '%' }} /></div>
          <div className={styles.stats}><span><Clock3 size={14} /> {minutes(path.total_study_seconds)} min learned</span><span><CalendarDays size={14} /> {dateLabel(path.last_active_at)}</span><span><Activity size={14} /> {streak} day streak</span></div>
          {path.status === 'active' && allMilestones.length > 0 && mastered.length >= allMilestones.length && <button className={styles.verifyGoalButton} onClick={() => setGoalCompletionOpen(true)}><Trophy size={15} /> Verify that I achieved my goal</button>}
        </section>
        <div className={styles.pathGrid}>
          <section className={styles.roadmapCard}><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>YOUR ROADMAP</span><h2>{path.roadmap?.title || 'Learning roadmap'}</h2></div><span className={styles.version}>v{path.roadmap_version}</span></div><p className={styles.roadmapSummary}>{path.roadmap?.summary}</p>
            {(path.roadmap?.phases || []).map((phase, phaseIndex) => <div className={styles.phase} key={phase.id}><div className={styles.phaseTitle}><span>{String(phaseIndex + 1).padStart(2, '0')}</span><div><strong>{phase.title}</strong><small>{phase.description}</small></div></div>
              {phase.milestones.map((milestone, index) => { const done = mastered.includes(milestone.id); return <article className={styles.milestone} key={milestone.id}><span className={done ? styles.doneDot : styles.todoDot}>{done ? <CheckCircle2 size={15} /> : <span>{index + 1}</span>}</span><div><strong>{milestone.title}</strong><small>{milestone.estimatedMinutes} min · {(milestone.chapters || []).map((chapter) => chapter.title).slice(0, 3).join(' · ') || milestone.topics.slice(0, 3).join(' · ')}</small><p>{milestone.objectives.slice(0, 2).join(' ')}</p></div>{!done && <button onClick={() => setActiveMilestone(milestone)}>Prove mastery</button>}</article>; })}
            </div>)}
          </section>
          <aside className={styles.tutorCard}><div className={styles.tutorHead}><div className={styles.novaIcon}><Image src={brandAssets.teacherCutout.src} width={brandAssets.teacherCutout.width} height={brandAssets.teacherCutout.height} alt="Teacher, Nerdlyy's robotic AI Teacher" className={styles.novaPortrait} /></div><div><strong>Learn with Teacher</strong><small>Your AI Teacher · Path Tutor</small></div><span className={styles.online} /></div><p className={styles.restoreNote}>Your latest confirmed checkpoint is synced to your account. You can continue on another device.</p>
            <div className={styles.chatLog}>{chat.length ? chat.map((item, i) => <div className={item.role === 'user' ? styles.userBubble : styles.novaBubble} key={i}><small>{item.role === 'user' ? 'You' : 'Teacher'}</small><p>{item.content}</p></div>) : <div className={styles.chatWelcome}><Sparkles size={20} /><strong>Welcome back.</strong><p>Ask Teacher about your current milestone, request an explanation, or work through a practice problem.</p></div>}{submitting && <div className={styles.thinking}><MotionAsset src={motionFeatureAssets.routeLoadingRing} width={22} height={22} /> Teacher is thinking…</div>}</div>
            <form className={styles.chatComposer} onSubmit={sendMessage}><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask Teacher about your learning goal…" rows={2} disabled={submitting || path.status !== 'active'} /><button type="submit" disabled={submitting || !message.trim() || path.status !== 'active'} aria-label="Send to Teacher"><Send size={17} /></button></form>
          </aside>
        </div>
        {goalCompletionOpen && <div className={styles.modalBackdrop}><section className={styles.masteryModal}><button className={styles.modalClose} onClick={() => setGoalCompletionOpen(false)}>×</button><span className={styles.eyebrow}>FINAL GOAL VERIFICATION</span><h2>Show Teacher what you can do now</h2><p>All roadmap milestones have verified evidence. Give a final explanation, solve a representative problem, or describe a practical project that demonstrates the original goal.</p><textarea rows={7} value={goalEvidence} onChange={(event) => setGoalEvidence(event.target.value)} placeholder="Describe your final demonstration, solution, or project…" /><button className={styles.primaryButton} onClick={verifyGoalCompletion} disabled={goalCompletionBusy || goalEvidence.trim().length < 20}>{goalCompletionBusy ? <LoaderCircle className={styles.spin} /> : <Trophy size={16} />} Submit final evidence</button></section></div>}
        {activeMilestone && <div className={styles.modalBackdrop}><section className={styles.masteryModal}><button className={styles.modalClose} onClick={() => setActiveMilestone(null)}>×</button><span className={styles.eyebrow}>MASTERY CHECK</span><h2>{activeMilestone.title}</h2><p>Explain the concept in your own words and show how you would solve or apply it. Teacher will review the evidence before this milestone can count as mastered.</p><textarea rows={7} value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder="Write your explanation, solution steps, or practical result…" /><button className={styles.primaryButton} onClick={verifyMastery} disabled={masteryBusy || evidence.trim().length < 20}>{masteryBusy ? <LoaderCircle className={styles.spin} /> : <CheckCircle2 size={16} />} Submit evidence for review</button></section></div>}
      </>}
    </section>;
  }

  return <section className={styles.page}>
    <header className={styles.dashboardHero}><div><span className={styles.eyebrow}><Route size={14} /> GOAL-DRIVEN LEARNING</span><h1>Learn with a direction.</h1><p>Tell Teacher what you want to achieve. Get a personal roadmap, build real skills, and pick up exactly where you left off.</p></div><button className={styles.primaryButton} onClick={() => setCreating((value) => !value)}><Plus size={17} /> Create a learning path</button></header>
    {error && !creating && <div className={styles.error} role="alert">{error}</div>}
    {paths.length > 0 && <div className={styles.summaryGrid}>
      <article className={styles.summaryCard}><span>Active paths</span><strong>{activePathCount}</strong><small>Journeys in progress</small></article>
      <article className={styles.summaryCard}><span>Overall progress</span><strong>{overallProgress}%</strong><small>Across all your paths</small></article>
      <article className={styles.summaryCard}><span>Learning time</span><strong>{totalLearningMinutes} min</strong><small>Time spent with Teacher</small></article>
      <article className={styles.summaryCard}><span>Goals verified</span><strong>{completedPathCount}</strong><small>Completed learning paths</small></article>
    </div>}
    {creating && <div className={styles.createBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setCreating(false); }}><form className={styles.createCard} onSubmit={createPath} role="dialog" aria-modal="true" aria-labelledby="create-path-title"><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>NEW LEARNING GOAL</span><h2 id="create-path-title">What do you want to achieve?</h2></div><button type="button" className={styles.closeButton} onClick={() => setCreating(false)} aria-label="Close create learning path">×</button></div>
      <label className={styles.field}>Your goal <span className={styles.requiredMark}>(required)</span><textarea value={goal} onChange={(e) => setGoal(e.target.value)} minLength={10} maxLength={2000} rows={3} aria-describedby="path-goal-hint" placeholder="Example: Master JavaScript from beginner to advanced and build full-stack web applications…" required /></label><small id="path-goal-hint" className={styles.fieldHint}>Required · Enter at least 10 characters so Teacher can prepare your learning path.</small>
      <div className={styles.formGrid}><label className={styles.field}>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="custom">Custom goal</option><option value="programming">Programming</option><option value="computer-science">Computer Science</option><option value="physics">Physics</option><option value="mathematics">Mathematics</option><option value="exam-preparation">Exam preparation</option><option value="project">Project skills</option></select></label><label className={styles.field}>Current knowledge<select value={level} onChange={(e) => setLevel(e.target.value)}><option value="unknown">Not sure — assess me</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label className={styles.field}>Target proficiency<input value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)} maxLength={80} /></label><label className={styles.field}>Weekly study time<select value={weeklyMinutes} onChange={(e) => setWeeklyMinutes(Number(e.target.value))}><option value={120}>2 hours</option><option value={300}>5 hours</option><option value={600}>10 hours</option><option value={900}>15 hours</option><option value={1500}>25 hours</option></select></label><label className={styles.field}>Target date (optional)<input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} min={new Date().toISOString().slice(0,10)} /></label><label className={styles.field}>Learning pace<select value={pace} onChange={(e) => setPace(e.target.value)}><option value="relaxed">Relaxed</option><option value="steady">Steady</option><option value="intensive">Intensive</option></select></label></div>
      <label className={styles.field}>Additional requirements (optional)<textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} maxLength={2000} rows={2} placeholder="Preferred tools, syllabus, project constraints, exam board…" /></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <button className={styles.primaryButton} type="submit" disabled={submitting}>{submitting ? <LoaderCircle className={styles.spin} /> : <Sparkles size={16} />} Let Teacher assess me</button>
    </form></div>}
    <section className={styles.dashboardSection}><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>YOUR LEARNING SPACE</span><h2>Your learning paths</h2></div><span className={styles.count}>{paths.length} paths</span></div>
      {paths.length ? <div className={styles.pathCards}>{paths.map((item) => <Link className={styles.pathCard} href={'/paths/' + item.id} key={item.id}><div className={styles.pathCardIcon}><BookOpen size={19} /></div><div className={styles.pathCardContent}><div className={styles.pathCardMeta}><span>{item.category.replaceAll('-', ' ')}</span><span className={item.status === 'paused' ? styles.paused : item.status === 'assessment' ? styles.assessing : styles.active}>{item.status}</span></div><h3>{item.title}</h3><p>{item.goal}</p><div className={styles.pathCardProgress}><span><i style={{ width: item.progress_percent + '%' }} /></span><small>{item.progress_percent}% complete</small></div><small className={styles.lastActive}>Updated {dateLabel(item.last_active_at || item.created_at)}</small></div><ArrowRight className={styles.cardArrow} size={18} /></Link>)}</div> : <div className={styles.emptyState}><div className={styles.emptyIcon}><MotionAsset src={motionFeatureAssets.pathEmptyBreathing} width={76} height={76} /></div><h2>Your next achievement starts here.</h2><p>Create a learning path around any goal — from mastering calculus to building a real software project.</p><button className={styles.primaryButton} onClick={() => setCreating(true)}><Plus size={16} /> Create your first path</button></div>}
    </section>
    <footer className={styles.footerNote}><Link href="/achievements"><Trophy size={13} /> View achievements</Link></footer>
  </section>;
}
