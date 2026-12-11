'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { Activity, ArrowLeft, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, LoaderCircle, Pause, Play, Plus, Route, Send, Target, Trophy } from 'lucide-react';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { createClientId } from '../../lib/clientId';
import { brandAssets } from '../../assets/assetRegistry';
import { motionFeatureAssets } from '../../assets/generated/feature-assets/motionAssets.generated';
import { MotionAsset } from '../../components/motion/MotionAsset';
import { Button } from '../../components/ui/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import styles from './PathsPage.module.css';
import { NerdlyyGlyph } from '../../components/ui/NerdlyyGlyph';
import { useFocusTrap } from '../../hooks/useFocusTrap';

type PathItem = {
  id: string; title: string; goal: string; category: string; status: string; progress_percent: number;
  roadmap_version: number; state_version: number; checkpoint?: Record<string, unknown>; target_level: string; weekly_minutes: number; pace: string;
  total_study_seconds: number; last_active_at?: string | null; created_at: string;
};
type AssessmentQuestion = { id: string; prompt: string; type: 'choice' | 'short'; options: string[] };
type PathResource = { kind: 'lesson' | 'lab' | 'practice' | 'track'; label: string; title: string; href: string };
type Milestone = { id: string; title: string; task?: string; deliverable?: string; objectives: string[]; prerequisites: string[]; chapters?: { id:string; title:string; topics:string[] }[]; topics: string[]; exercises: string[]; assessmentCriteria: string[]; estimatedMinutes: number; completionConditions: string[]; resources?: PathResource[] };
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
const localDateInputValue = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const dateLabel = (value?: string | null) => {
  if (!value) return 'No target date';
  // Date-only strings ('YYYY-MM-DD') parse as UTC midnight: in negative-offset
  // timezones the label showed the PREVIOUS day. Anchor them to local noon.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00') : new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No target date';
};

function mergePathSnapshot(current: FullPath | null, incoming: FullPath): FullPath {
  if (!current?.roadmap?.phases || !incoming?.roadmap?.phases) return incoming;
  const existingResources = new Map<string, PathResource[]>();
  for (const phase of current.roadmap.phases) {
    for (const milestone of phase.milestones || []) {
      if (Array.isArray(milestone.resources)) existingResources.set(milestone.id, milestone.resources);
    }
  }
  return {
    ...current,
    ...incoming,
    roadmap: {
      ...incoming.roadmap,
      phases: incoming.roadmap.phases.map((phase) => ({
        ...phase,
        milestones: (phase.milestones || []).map((milestone) => ({
          ...milestone,
          resources: Array.isArray(milestone.resources)
            ? milestone.resources
            : existingResources.get(milestone.id) || [],
        })),
      })),
    },
  };
}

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
  const [targetLevel, setTargetLevel] = useState('Achieve the stated outcome');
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
  const tutorLogRef = useRef<HTMLDivElement>(null);
  const tutorNearBottom = useRef(true);
  const pathLoadRequest = useRef(0);
  const createPathDialogRef = useFocusTrap<HTMLFormElement>(creating);
  const goalReviewDialogRef = useFocusTrap<HTMLElement>(goalCompletionOpen);
  const milestoneDialogRef = useFocusTrap<HTMLElement>(Boolean(activeMilestone));

  const loadList = useCallback(async () => {
    const data = await requestJson('/api/paths');
    setPaths(Array.isArray(data.paths) ? data.paths as PathItem[] : []);
  }, []);
  const loadPath = useCallback(async () => {
    if (!pathId) return;
    const requestId = ++pathLoadRequest.current;
    const requestedPathId = pathId;
    const data = await requestJson('/api/paths/' + requestedPathId);
    if (requestId !== pathLoadRequest.current) return;
    const next = data.path as FullPath;
    if (!next || typeof next !== 'object' || next.id !== requestedPathId) throw new Error('This learning path could not be found.');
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
    return () => {
      live = false;
      // Invalidate any in-flight response when navigating to another path.
      pathLoadRequest.current += 1;
    };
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
    if (!activeMilestone && !goalCompletionOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || masteryBusy || goalCompletionBusy) return;
      setActiveMilestone(null);
      setGoalCompletionOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeMilestone, goalCompletionOpen, masteryBusy, goalCompletionBusy]);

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

  useEffect(() => {
    if (!tutorNearBottom.current) return;
    const log = tutorLogRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [chat.length, submitting]);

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
      const data = await requestJson('/api/paths/' + path.id + '/tutor', { method: 'POST', body: JSON.stringify({ message: text, requestId: createClientId() }) });
      if (data.path) setPath((current) => mergePathSnapshot(current, data.path as FullPath));
      if (typeof data.reply === 'string' && data.reply.trim()) {
        setChat((current) => [...current, { role: 'assistant', content: data.reply as string }]);
      }
      // A successful tutor turn must not be reported as failed just because a
      // secondary history refresh is temporarily unavailable.
      void loadPath().catch(() => undefined);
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
      setPath((current) => mergePathSnapshot(current, data.path as FullPath));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update this path.'); await loadPath(); }
    finally { setSubmitting(false); }
  };

  const saveGoal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!path) return;
    setSubmitting(true); setError('');
    try {
      const data = await requestJson('/api/paths/' + path.id, { method: 'PATCH', body: JSON.stringify({ goal: goalDraft, targetLevel: targetDraft, weeklyMinutes: weeklyDraft, pace: paceDraft, stateVersion: path.state_version }) });
      setPath((current) => mergePathSnapshot(current, data.path as FullPath)); setEditingGoal(false);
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
        setPath((current) => mergePathSnapshot(current, data.path as FullPath));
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
      if (data.path) setPath((current) => mergePathSnapshot(current, data.path as FullPath));
      if (data.passed === true) {
        setEvidence('');
        setActiveMilestone(null);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Mastery could not be verified.'); }
    finally { setMasteryBusy(false); }
  };

  if (loading || loadedKey !== (pathId || 'list')) return <section className={styles.page}><div className={styles.loading}><LoaderCircle className={styles.spin} /> Loading your learning space…</div></section>;

  if (pathId && (!path || path.id !== pathId)) {
    return <section className={styles.page}>
      <div className={styles.topline}><Link href="/paths"><ArrowLeft size={16} /> All paths</Link><span>NERDLYY PATHS</span></div>
      <div className={styles.error} role="alert">{error || 'This learning path is unavailable.'}</div>
      <Button type="button" variant="primary" onClick={() => { setLoading(true); setError(''); void loadPath().catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not reload this learning path.')).finally(() => setLoading(false)); }}>Try again</Button>
    </section>;
  }

  if (pathId && path) {
    const questions = path.assessment?.questions || [];
    return <section className={styles.page}>
      <div className={styles.topline}><Link href="/paths"><ArrowLeft size={16} /> All paths</Link><span>NERDLYY PATHS</span></div>
      <header className={styles.pathHero}>
        <div><span className={styles.eyebrow}><Route size={14} /> YOUR OUTCOME PLAN</span><h1>{path.title}</h1><p>{path.goal}</p></div>
        {path.status === 'completed' && <span className={styles.completedBadge}><Trophy size={15} /> Goal verified</span>}
        {path.status !== 'assessment' && path.status !== 'completed' && <div className={styles.pathActions}><Button variant="secondary" onClick={() => { setGoalDraft(path.goal); setTargetDraft(path.target_level); setWeeklyDraft(path.weekly_minutes); setPaceDraft(path.pace); setEditingGoal(true); }}>Edit goal</Button><Button variant="secondary" onClick={reviseRoadmap} disabled={revising || path.status === 'paused'} title={path.status === 'paused' ? 'Resume this path before revising its roadmap' : undefined}>{revising ? <LoaderCircle className={styles.spin} /> : <NerdlyyGlyph name="planner" size={15} />} Revise roadmap</Button><Button variant="secondary" onClick={changeStatus} disabled={submitting}>{path.status === 'paused' ? <Play size={15} /> : <Pause size={15} />}{path.status === 'paused' ? 'Resume path' : 'Pause path'}</Button></div>}
      </header>
      {error && <div className={styles.error}>{error}</div>}
      {editingGoal && <form className={styles.editGoal} onSubmit={saveGoal}><div className={styles.sectionHeader}><strong>Update your learning goal</strong><IconButton label="Close goal editor" variant="ghost" icon={<span aria-hidden="true">×</span>} onClick={() => setEditingGoal(false)} /></div><label className={styles.field}>Goal<textarea rows={3} value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} minLength={10} maxLength={2000} /></label><div className={styles.formGrid}><label className={styles.field}>Success criteria<input value={targetDraft} onChange={(e) => setTargetDraft(e.target.value)} maxLength={80} /></label><label className={styles.field}>Weekly minutes<input type="number" min={30} max={3000} value={weeklyDraft} onChange={(e) => setWeeklyDraft(Number(e.target.value))} /></label><label className={styles.field}>Pace<select value={paceDraft} onChange={(e) => setPaceDraft(e.target.value)}><option value="relaxed">Relaxed</option><option value="steady">Steady</option><option value="intensive">Intensive</option></select></label></div><Button variant="primary" type="submit" disabled={submitting}>Save goal changes</Button></form>}
      {path.status === 'assessment' ? <section className={styles.assessmentCard}>
        <div className={styles.sectionIcon}><Target /></div><span className={styles.eyebrow}>QUICK SKILLS CHECK</span><h2>Find the right starting point</h2><p>Answer these short, goal-specific questions. Teacher uses your demonstrated gaps—not just your self-rating—to choose what you should work on first.</p>
        <div className={styles.questionList}>{questions.map((question, index) => <div className={styles.question} key={question.id}><strong>{index + 1}. {question.prompt}</strong>{question.type === 'choice' ? <div className={styles.options}>{question.options.map((option) => <label key={option}><input type="radio" name={question.id} checked={answers[question.id] === option} onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))} /><span>{option}</span></label>)}</div> : <textarea value={answers[question.id] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} placeholder="Explain what you know…" rows={3} />}</div>)}</div>
        <Button variant="primary" onClick={submitAssessment} disabled={submitting || questions.length === 0 || questions.some((q) => !(answers[q.id] || '').trim())}>{submitting ? <LoaderCircle className={styles.spin} /> : <NerdlyyGlyph name="planner" size={16} />} Build my action plan</Button>
      </section> : <>
        <section className={styles.progressCard}>
          <div><span className={styles.eyebrow}>YOUR PROGRESS</span><strong>{path.progress_percent}%</strong><small>{mastered.length} of {allMilestones.length} milestones verified</small></div>
          <div className={styles.progressTrack}><span style={{ width: path.progress_percent + '%' }} /></div>
          <div className={styles.stats}><span><Clock3 size={14} /> {minutes(path.total_study_seconds)} min learned</span><span><CalendarDays size={14} /> {dateLabel(path.last_active_at)}</span><span><Activity size={14} /> {streak} day streak</span></div>
          {path.status === 'active' && allMilestones.length > 0 && mastered.length >= allMilestones.length && <Button variant="primary" onClick={() => setGoalCompletionOpen(true)} icon={<Trophy size={15} />}> Verify that I achieved my goal</Button>}
        </section>
        <div className={styles.pathGrid}>
          <section className={styles.roadmapCard}><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>THE WORK PLAN</span><h2>{path.roadmap?.title || 'Learning roadmap'}</h2></div><span className={styles.version}>v{path.roadmap_version}</span></div><p className={styles.roadmapSummary}>{path.roadmap?.summary}</p>
            {(path.roadmap?.phases || []).map((phase, phaseIndex) => <div className={styles.phase} key={phase.id}><div className={styles.phaseTitle}><span>{String(phaseIndex + 1).padStart(2, '0')}</span><div><strong>{phase.title}</strong><small>{phase.description}</small></div></div>
              {(phase.milestones || []).map((milestone, index) => { const done = mastered.includes(milestone.id); return <article className={styles.milestone} key={milestone.id}>
                <span className={done ? styles.doneDot : styles.todoDot}>{done ? <CheckCircle2 size={15} /> : <span>{index + 1}</span>}</span>
                <div className={styles.milestoneContent}>
                  <div className={styles.milestoneTitleRow}><strong>{milestone.title}</strong><span>{milestone.estimatedMinutes} min</span></div>
                  <p className={styles.milestoneTask}>{milestone.task || milestone.exercises?.[0] || milestone.objectives?.[0] || 'Work through this focused learning step.'}</p>
                  {milestone.deliverable && <p className={styles.milestoneDeliverable}><strong>Make:</strong> {milestone.deliverable}</p>}
                  {(milestone.exercises || []).filter((exercise) => exercise !== milestone.task).slice(0, 3).length > 0 && <ul className={styles.milestoneExercises}>{(milestone.exercises || []).filter((exercise) => exercise !== milestone.task).slice(0, 3).map((exercise, exerciseIndex) => <li key={exerciseIndex}>{exercise}</li>)}</ul>}
                  {milestone.completionConditions?.length > 0 && <p className={styles.milestoneProof}><strong>Done when:</strong> {milestone.completionConditions.slice(0, 2).join(' ')}</p>}
                  {(milestone.resources || []).length > 0 && <div className={styles.milestoneResources}>{milestone.resources?.map((resource) => <Link href={resource.href} key={resource.kind + resource.href}>{resource.label} <ArrowRight size={12} /></Link>)}</div>}
                </div>
                {!done && <Button variant="secondary" size="md" onClick={() => setActiveMilestone(milestone)}>Prove mastery</Button>}
              </article>; })}
            </div>)}
          </section>
          <aside className={styles.tutorCard}><div className={styles.tutorHead}><div className={styles.teacherIcon}><Image src={brandAssets.teacherCutout.src} width={brandAssets.teacherCutout.width} height={brandAssets.teacherCutout.height} alt="Teacher" className={styles.teacherPortrait} /></div><div><strong>Teacher · Path coach</strong><small>Work through the next step</small></div><span className={path.status === 'active' ? styles.online : styles.offline} aria-label={path.status === 'active' ? 'Path active' : 'Path paused'} /></div><p className={styles.restoreNote}>Progress is saved to your account and available when you sign in on another device.</p>
            <div className={styles.chatLog} ref={tutorLogRef} onScroll={(event) => { const log = event.currentTarget; tutorNearBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight < 96; }}>{chat.length ? chat.map((item, i) => <div className={item.role === 'user' ? styles.userBubble : styles.teacherBubble} key={i}><small>{item.role === 'user' ? 'You' : 'Teacher'}</small><p>{item.content}</p></div>) : <div className={styles.chatWelcome}><NerdlyyGlyph name="classroom" size={20} /><strong>Make progress on a real task</strong><p>Ask Teacher to explain a blocker, walk through an exercise, review your approach, or help you improve the deliverable.</p></div>}{submitting && <div className={styles.thinking}><MotionAsset src={motionFeatureAssets.routeLoadingRing} width={22} height={22} /> Preparing a reply…</div>}</div>
            <form className={styles.chatComposer} onSubmit={sendMessage}><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask about a milestone or topic…" rows={2} disabled={submitting || path.status !== 'active'} aria-label="Message the path tutor" /><IconButton label="Send message" type="submit" variant="primary" icon={<Send size={17} />} isDisabled={submitting || !message.trim() || path.status !== 'active'} /></form>{path.status !== 'active' && <small className={styles.composerHint}>{path.status === 'paused' ? 'Resume this path to message the tutor.' : 'This learning path is complete.'}</small>}
          </aside>
        </div>
        {goalCompletionOpen && <div className={styles.modalBackdrop}><section ref={goalReviewDialogRef} className={styles.masteryModal} role="dialog" aria-modal="true" aria-labelledby="goal-review-title"><IconButton label="Close goal review" variant="ghost" icon={<span aria-hidden="true">×</span>} onClick={() => setGoalCompletionOpen(false)} /><span className={styles.eyebrow}>FINAL GOAL REVIEW</span><h2 id="goal-review-title">Show how you meet this goal</h2><p>Summarize what you learned, solve a representative problem, or describe a project that demonstrates the goal you set.</p><label className={styles.field}>Your evidence<textarea rows={7} value={goalEvidence} onChange={(event) => setGoalEvidence(event.target.value)} placeholder="Describe your explanation, solution, or project…" aria-describedby="goal-evidence-hint" autoFocus /></label><small id="goal-evidence-hint" className={styles.fieldHint}>Enter at least 20 characters to submit for review.</small><Button variant="primary" onClick={verifyGoalCompletion} disabled={goalCompletionBusy || goalEvidence.trim().length < 20}>{goalCompletionBusy ? <LoaderCircle className={styles.spin} /> : <Trophy size={16} />} Submit for review</Button></section></div>}
        {activeMilestone && <div className={styles.modalBackdrop}><section ref={milestoneDialogRef} className={styles.masteryModal} role="dialog" aria-modal="true" aria-labelledby="milestone-review-title"><IconButton label="Close mastery check" variant="ghost" icon={<span aria-hidden="true">×</span>} onClick={() => setActiveMilestone(null)} /><span className={styles.eyebrow}>MASTERY CHECK</span><h2 id="milestone-review-title">{activeMilestone.title}</h2><p>{activeMilestone.task || 'Complete this step and show your work.'} {activeMilestone.deliverable ? 'Your deliverable: ' + activeMilestone.deliverable : ''} Teacher will check your evidence against the step objectives and success criteria.</p><label className={styles.field}>Your work / evidence<textarea rows={7} value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder="Show your reasoning, solution, code excerpt, test result, or project work…" aria-describedby="mastery-evidence-hint" autoFocus /></label><small id="mastery-evidence-hint" className={styles.fieldHint}>Include enough detail for Teacher to verify the result, not just say that it is done.</small><Button variant="primary" onClick={verifyMastery} disabled={masteryBusy || evidence.trim().length < 20}>{masteryBusy ? <LoaderCircle className={styles.spin} /> : <CheckCircle2 size={16} />} Submit for review</Button></section></div>}
      </>}
    </section>;
  }

  return <section className={styles.page}>
    <header className={styles.dashboardHero}><div><span className={styles.eyebrow}><Route size={14} /> OUTCOME-DRIVEN LEARNING</span><h1>Turn a goal into work you can finish.</h1><p>Get a quick skills check, a focused sequence of study and build tasks, links to relevant Nerdlyy lessons and practice, and evidence-based feedback from Teacher.</p></div><Button variant="primary" onClick={() => setCreating((value) => !value)} icon={<Plus size={17} />}> Plan an outcome</Button></header>
    {error && !creating && <div className={styles.error} role="alert">{error}</div>}
    {paths.length > 0 && <div className={styles.summaryGrid}>
      <article className={styles.summaryCard}><span>Active paths</span><strong>{activePathCount}</strong><small>Currently in progress</small></article>
      <article className={styles.summaryCard}><span>Overall progress</span><strong>{overallProgress}%</strong><small>Across all your paths</small></article>
      <article className={styles.summaryCard}><span>Learning time</span><strong>{totalLearningMinutes} min</strong><small>Time spent studying</small></article>
      <article className={styles.summaryCard}><span>Goals verified</span><strong>{completedPathCount}</strong><small>Completed learning paths</small></article>
    </div>}
    {creating && <div className={styles.createBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setCreating(false); }}><form ref={createPathDialogRef} className={styles.createCard} onSubmit={createPath} role="dialog" aria-modal="true" aria-labelledby="create-path-title"><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>PLAN A CONCRETE OUTCOME</span><h2 id="create-path-title">What outcome are you working toward?</h2></div><IconButton label="Close create learning path" variant="ghost" icon={<span aria-hidden="true">×</span>} onClick={() => setCreating(false)} /></div>
      <label className={styles.field}>Your goal <span className={styles.requiredMark}>(required)</span><textarea value={goal} onChange={(e) => setGoal(e.target.value)} minLength={10} maxLength={2000} rows={3} aria-describedby="path-goal-hint" placeholder="Example: Prepare for my Grade 11 CS exam and score 85%+, or build a Python tool that exports a clean URL report." required autoFocus /></label><small id="path-goal-hint" className={styles.fieldHint}>State the result you want, not just the subject. Include an exam/board, project output, or skill you want to demonstrate.</small>
      <div className={styles.formGrid}><label className={styles.field}>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="exam-preparation">Prepare for an exam</option><option value="project">Build a project</option><option value="programming">Learn a programming skill</option><option value="computer-science">Computer Science</option><option value="physics">Physics</option><option value="mathematics">Mathematics</option><option value="custom">Other outcome</option></select></label><label className={styles.field}>Current knowledge<select value={level} onChange={(e) => setLevel(e.target.value)}><option value="unknown">Not sure — assess me</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label className={styles.field}>What does success look like?<input value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)} maxLength={80} placeholder="e.g. Score 85%+ or ship a tested working project" /></label><label className={styles.field}>Weekly study time<select value={weeklyMinutes} onChange={(e) => setWeeklyMinutes(Number(e.target.value))}><option value={120}>2 hours</option><option value={300}>5 hours</option><option value={600}>10 hours</option><option value={900}>15 hours</option><option value={1500}>25 hours</option></select></label><label className={styles.field}>Target date (optional)<input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} min={localDateInputValue()} /></label><label className={styles.field}>Learning pace<select value={pace} onChange={(e) => setPace(e.target.value)}><option value="relaxed">Relaxed</option><option value="steady">Steady</option><option value="intensive">Intensive</option></select></label></div>
      <label className={styles.field}>Constraints or context (optional)<textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} maxLength={2000} rows={2} placeholder="Exam board and syllabus, tools/frameworks, project requirements, weak areas, or deadline details…" /></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <Button variant="primary" type="submit" disabled={submitting || goal.trim().length < 10}>{submitting ? <LoaderCircle className={styles.spin} /> : <NerdlyyGlyph name="planner" size={16} />} Build my plan</Button>
    </form></div>}
    <section className={styles.dashboardSection}><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>YOUR LEARNING SPACE</span><h2>Your learning paths</h2></div><span className={styles.count}>{paths.length} paths</span></div>
      {paths.length ? <div className={styles.pathCards}>{paths.map((item) => <Link className={styles.pathCard} data-motion="surface lift" href={'/paths/' + item.id} key={item.id}><div className={styles.pathCardIcon}><BookOpen size={19} /></div><div className={styles.pathCardContent}><div className={styles.pathCardMeta}><span>{item.category.replaceAll('-', ' ')}</span><span className={item.status === 'paused' ? styles.paused : item.status === 'assessment' ? styles.assessing : styles.active}>{item.status}</span></div><h3>{item.title}</h3><p>{item.goal}</p><div className={styles.pathCardProgress}><span><i style={{ width: item.progress_percent + '%' }} /></span><small>{item.progress_percent}% complete</small></div><small className={styles.lastActive}>Updated {dateLabel(item.last_active_at || item.created_at)}</small></div><ArrowRight className={styles.cardArrow} size={18} /></Link>)}</div> : <div className={styles.emptyState}><div className={styles.emptyIcon}><MotionAsset src={motionFeatureAssets.pathEmptyBreathing} width={76} height={76} /></div><h2>Start with one outcome.</h2><p>Use Paths for a concrete outcome: prepare for an exam, close a skill gap, or build something. You get focused tasks, relevant lessons, practice links, and checks that test what you can actually do.</p><Button variant="primary" onClick={() => setCreating(true)} icon={<Plus size={16} />}> Create a learning path</Button></div>}
    </section>
    <footer className={styles.footerNote}><Link href="/achievements"><Trophy size={13} /> View achievements</Link></footer>
  </section>;
}
