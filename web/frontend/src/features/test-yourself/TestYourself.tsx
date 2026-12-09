'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Activity, ArrowLeft, ArrowRight, BookOpenCheck,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, FileCheck2,
  LoaderCircle, LockKeyhole, Play, RotateCcw, Save, ShieldCheck,
  Timer,
} from 'lucide-react';
import styles from './TestYourself.module.css';
import { getTestSessionDeadline, getTestSessionRemainingSeconds } from './sessionTiming';

type Subject = { id: string; name: string; slug: string; description: string };
type Chapter = { id: string; subject_id: string; name: string };
type Topic = { id: string; chapter_id: string; parent_id: string | null; name: string };
type Question = { id: string; question: string; type: string; options: string[]; difficulty: string; topic: string; marks: number; negativeMarks: number };
type Review = Question & { studentAnswer: unknown; correctAnswer: unknown; explanation: string; isCorrect: boolean; earned: number; rubric?: Record<string, unknown> };
type Session = { id: string; mode?: string; config?: Record<string, unknown>; started_at?: string; expires_at?: string; duration_seconds?: number; status?: string; startedAt?: string; expiresAt?: string; durationSeconds?: number; answers?: Record<string, unknown>; result?: { score: number; maxScore: number; correctCount: number; totalCount: number; accuracy: number; timeTakenSeconds?: number; review: Review[] } };
type Analytics = { attempted: number; completed: number; averageScore: number; highestScore: number; accuracy: number; subjectPerformance: { subject: string; attempted: number; score: number }[]; topicPerformance: { topic: string; attempted: number; accuracy: number }[]; scoreProgression: { date: string; score: number; subject: string }[] };
type Config = { subjectId: string; subjectName: string; chapterId: string; chapterName: string; topicId: string; topicName: string; mixedTopics: boolean; difficulty: string; count: number; durationMinutes: number; language: string; questionTypes: string[]; personalization: string[] };

const initialConfig: Config = {
  subjectId: '', subjectName: 'Physics', chapterId: '', chapterName: '', topicId: '', topicName: '',
  mixedTopics: false, difficulty: 'medium', count: 10, durationMinutes: 15,
  language: 'English', questionTypes: ['mcq', 'true_false'], personalization: [],
};
const safeDisplayDate = (value: unknown) => {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return 'Date unavailable';
  return new Date(value).toLocaleDateString();
};
const typeLabels: Record<string, string> = {
  mcq: 'MCQs', true_false: 'True / False', multiple_select: 'Multiple-select',
  short_answer: 'Short answer', numerical: 'Numerical',
};
const modules = [
  { id: 'ai', title: 'Practice Builder', description: 'Choose a subject, chapter, or topic and create a focused practice test.', icon: BookOpenCheck, accent: 'blue' },
  { id: 'verified', title: 'Verified Tests', description: 'Practice from administrator-reviewed question banks only.', icon: ShieldCheck, accent: 'orange' },
  { id: 'quick', title: 'Quick Quiz', description: 'A short objective quiz when you have a few spare minutes.', icon: Timer, accent: 'blue' },
  { id: 'results', title: 'My Results', description: 'Review every attempt, answer and explanation.', icon: FileCheck2, accent: 'blue' },
  { id: 'analytics', title: 'Performance Analytics', description: 'See your progress, accuracy and topics to revisit.', icon: Activity, accent: 'blue' },
];

export function TestYourself() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [recent, setRecent] = useState<Record<string, unknown>[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [config, setConfig] = useState<Config>(initialConfig);
  // The friend-challenge link (?challenge=<id>) is derived from the URL instead
  // of module state so challenge mode is active for the entire lifetime of the
  // page. The learner's manual module choice starts unset and falls back to the
  // challenge module; every explicit selection takes precedence afterwards.
  const challengeParam = useSearchParams().get('challenge');
  const challengeId = challengeParam ?? '';
  const [moduleChoice, setModuleChoice] = useState<string | null>(null);
  const activeModule = moduleChoice ?? (challengeId ? 'verified' : 'ai');
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState<Session['result'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [notice, setNotice] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [customChapter, setCustomChapter] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [subtopicId, setSubtopicId] = useState('');
  const [customSubtopic, setCustomSubtopic] = useState('');
  const [customLanguage, setCustomLanguage] = useState('');
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [submissionError, setSubmissionError] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveController = useRef<AbortController | null>(null);
  const saveAttempts = useRef(0);
  const autoSubmitAttempts = useRef(0);
  const autoSubmitLastAttemptAt = useRef(0);
  const current = questions[index];
  const usesCatalogOnly = activeModule === 'verified' || activeModule === 'quick';

  useEffect(() => {
    if (!challengeId || !subjects.length) return;
    let cancelled = false;
    void fetch('/api/learning/social', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw new Error('The challenge could not be loaded.');
      const body = await response.json() as { challenges?: Array<{ id: string; status: string; subject_slug: string; topic_id: string | null }> };
      const challenge = body.challenges?.find((item) => item.id === challengeId && item.status === 'accepted');
      if (!challenge) throw new Error('This challenge is not awaiting your verified test.');
      const subject = subjects.find((item) => item.slug === challenge.subject_slug);
      if (!subject) throw new Error('The challenge subject is not currently available in Test Yourself.');
      if (!cancelled) {
        setConfig((currentConfig) => ({ ...currentConfig, subjectId: subject.id, subjectName: subject.name,
          chapterId: '', chapterName: '', topicId: challenge.topic_id ?? '', topicName: '', mixedTopics: !challenge.topic_id }));
        setNotice('Challenge ready: ' + subject.name + '. Finish a verified assessment before the deadline.');
      }
    }).catch((error) => { if (!cancelled) setNotice(error instanceof Error ? error.message : 'The challenge could not be loaded.'); });
    return () => { cancelled = true; };
  // subjects is a fresh array after every catalog load; depending on its
  // identity re-fired this fetch on every reload (catalog → setSubjects →
  // challenge refetch → setConfig → catalog …). A stable slug signature breaks
  // the cycle while still reacting to real catalog changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeId, subjects.map((item) => item.slug).join(',')]);
  // Visible while the learner has not chosen a module and no flow message
  // replaces it; an active challenge always explains itself this way.
  const challengeIntro = challengeId && !moduleChoice && !notice && !session && !result
    ? 'Friend challenge mode is active. Select the invited subject and complete a verified test to submit your result.'
    : '';
  const displayNotice = notice || challengeIntro;
  const hasCustomCatalogFields = Boolean(customSubject.trim() || customChapter.trim() || customTopic.trim() || customSubtopic.trim());
  const startHint = needsSignIn ? 'Sign in before starting a test.' : loading ? '' : activeModule === 'ai'
    ? !config.subjectId && !customSubject.trim()
      ? 'Choose a catalog subject or enter a custom subject to continue.'
      : config.questionTypes.length === 0
        ? 'Select at least one question type to continue.'
        : ''
    : !config.subjectId
      ? 'Choose a catalog subject to continue.'
      : usesCatalogOnly && hasCustomCatalogFields
        ? 'Verified Tests and Quick Quiz use catalog subjects only. Use AI Practice for custom topics.'
        : '';
  const canStartTest = !loading && !busy && !needsSignIn && !startHint;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const catalogResponse = await fetch('/api/test-yourself', { cache: 'no-store' });
      if (catalogResponse.status === 401) {
        setNeedsSignIn(true);
        setSubjects([]); setChapters([]); setTopics([]); setAnalytics(null); setRecent([]);
        setNotice('Sign in to create tests and access your results.');
        return;
      }
      const catalog = await catalogResponse.json();
      if (!catalogResponse.ok) throw new Error(catalog.error || 'Test catalog is unavailable.');
      setNeedsSignIn(false);
      setSubjects(catalog.subjects ?? []);
      setChapters(catalog.chapters ?? []);
      setTopics(catalog.topics ?? []);
      const resultResponse = await fetch('/api/test-yourself/results', { cache: 'no-store' });
      if (resultResponse.status === 401) {
        setNeedsSignIn(true);
        setSubjects([]); setChapters([]); setTopics([]); setAnalytics(null); setRecent([]);
        setNotice('Your session expired. Sign in again to access your results.');
        return;
      }
      const analyticsBody = await resultResponse.json();
      if (resultResponse.ok) { setAnalytics(analyticsBody.analytics); setRecent(analyticsBody.sessions ?? catalog.recent ?? []); }
      else setRecent(catalog.recent ?? []);
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Test Yourself could not be loaded.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  const searchTerm = catalogSearch.trim().toLocaleLowerCase();
  const subjectChapters = useMemo(() => chapters.filter((item) => item.subject_id === config.subjectId && (!searchTerm || item.name.toLocaleLowerCase().includes(searchTerm))), [chapters, config.subjectId, searchTerm]);
  const chapterTopics = useMemo(() => topics.filter((item) => item.chapter_id === config.chapterId && !item.parent_id && (!searchTerm || item.name.toLocaleLowerCase().includes(searchTerm))), [topics, config.chapterId, searchTerm]);
  const subtopics = useMemo(() => topics.filter((item) => item.parent_id === config.topicId && (!searchTerm || item.name.toLocaleLowerCase().includes(searchTerm))), [topics, config.topicId, searchTerm]);
  const subjectOptions = useMemo(() => subjects.filter((item) => !searchTerm || item.name.toLocaleLowerCase().includes(searchTerm)), [subjects, searchTerm]);

  const startTest = async (mode: 'ai' | 'verified' | 'quick') => {
    if (busy) return;
    const subjectName = customSubject.trim() || config.subjectName || subjects.find((item) => item.id === config.subjectId)?.name || 'Custom subject';
    const chapterName = customChapter.trim() || config.chapterName;
    const topicName = config.mixedTopics ? '' : customSubtopic.trim() || customTopic.trim() || config.topicName;
    if (mode !== 'ai' && (!config.subjectId || customSubject.trim() || customChapter.trim() || customTopic.trim() || customSubtopic.trim())) { setNotice('Verified Tests and Quick Quiz use catalog subjects and topics only. Use AI Practice for custom topics.'); return; }
    if (!config.subjectId && !customSubject.trim()) { setNotice('Choose a catalog subject or enter your own subject first.'); return; }
    setBusy(true); setNotice('Preparing your examination…');
    try {
      const count = mode === 'quick' ? config.count : config.count;
      const response = await fetch('/api/test-yourself', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode, challengeId: challengeId || null, subjectId: customSubject.trim() ? null : config.subjectId, subjectName,
          chapterId: customSubject.trim() || customChapter.trim() ? null : config.chapterId, chapterName,
          topicId: config.mixedTopics || customSubject.trim() || customChapter.trim() || customTopic.trim() || customSubtopic.trim() ? null : subtopicId || config.topicId, topicName, mixedTopics: config.mixedTopics,
          difficulty: config.difficulty, count, durationMinutes: config.durationMinutes,
          language: customLanguage.trim() || config.language, questionTypes: mode === 'quick' ? ['mcq', 'true_false', 'multiple_select', 'numerical'] : config.questionTypes, personalization: config.personalization,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'The test could not be started.');
      if (!body.session || !Array.isArray(body.questions) || body.questions.length === 0) {
        throw new Error('This test did not return any questions. Choose another topic or try again.');
      }
      autoSubmitAttempts.current = 0;
      autoSubmitLastAttemptAt.current = 0;
      setSession({ ...body.session, config: body.config, mode }); setQuestions(body.questions); setAnswers({});
      setReviewed([]); setIndex(0); setResult(null); setPendingSubmit(false); setSubmissionError(false); setSaveStatus('Saved');
      setRemaining(getTestSessionRemainingSeconds(body.session) ?? 0);
      setModuleChoice('exam'); setNotice('');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The test could not be started.'); }
    finally { setBusy(false); }
  };

  const submitTest = useCallback(async (automatic = false) => {
    if (!session || pendingSubmit || result) return;
    setPendingSubmit(true);
    setSubmissionError(false);
    try {
      const response = await fetch(`/api/test-yourself/sessions/${session.id}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: { ...answers, __reviewed: reviewed } }),
      });
      const body = await response.json();
      if (response.status === 409 && body.code === 'TEST_EXPIRED') {
        setSession((currentSession) => currentSession ? { ...currentSession, status: 'expired' } : currentSession);
        setModuleChoice('results');
        await load();
        setNotice('Time expired before the server received your submission. This attempt is closed and was not graded.');
        return;
      }
      if (!response.ok) throw new Error(body.error || 'Submission failed.');
      setSubmissionError(false);
      autoSubmitAttempts.current = 0;
      autoSubmitLastAttemptAt.current = 0;
      setResult(body.result); setModuleChoice('result'); setNotice(automatic ? 'Time expired. Your answers were submitted automatically.' : 'Your test has been submitted.');
      await load();
    } catch (error) {
      setSubmissionError(true);
      if (automatic) {
        autoSubmitAttempts.current += 1;
        autoSubmitLastAttemptAt.current = Date.now();
      }
      setNotice(error instanceof Error ? error.message : 'Submission failed. Your answers are preserved; retry when the connection is available.');
    } finally { setPendingSubmit(false); }
  }, [session, pendingSubmit, result, answers, reviewed, load]);

  useEffect(() => {
    if (!session || activeModule !== 'exam' || result) return;
    const deadline = getTestSessionDeadline(session);
    if (deadline === null) return;
    const tick = () => {
      const secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft > 0 || pendingSubmit || result) return;
      const retryAfter = Math.min(30_000, 5_000 * (2 ** Math.min(autoSubmitAttempts.current, 3)));
      if (Date.now() - autoSubmitLastAttemptAt.current < retryAfter) return;
      autoSubmitLastAttemptAt.current = Date.now();
      void submitTest(true);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session, activeModule, result, pendingSubmit, submitTest]);

  useEffect(() => {
    if (!session || activeModule !== 'exam' || result) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveController.current?.abort();
    const controller = new AbortController();
    saveController.current = controller;
    saveAttempts.current = 0;
    const persistAnswers = async () => {
      if (controller.signal.aborted) return;
      setSaveStatus('Saving…');
      try {
        const response = await fetch('/api/test-yourself/sessions/' + session.id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: { ...answers, __reviewed: reviewed } }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Autosave was rejected.');
        if (!controller.signal.aborted) {
          saveAttempts.current = 0;
          setSaveStatus('Saved');
        }
      } catch {
        if (controller.signal.aborted) return;
        setSaveStatus('Save pending');
        const attempt = ++saveAttempts.current;
        const retryDelay = Math.min(15_000, 1_500 * (2 ** Math.min(attempt - 1, 3)));
        saveTimer.current = setTimeout(() => { void persistAnswers(); }, retryDelay);
      }
    };
    saveTimer.current = setTimeout(() => { void persistAnswers(); }, 1200);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      controller.abort();
      if (saveController.current === controller) saveController.current = null;
    };
  }, [answers, reviewed, session, activeModule, result]);

  const openSession = async (id: string) => {
    setBusy(true);
    try {
      const response = await fetch('/api/test-yourself/sessions/' + id, { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'This test could not be opened.');
      if (!body.session || !Array.isArray(body.questions)) throw new Error('The saved test response is incomplete.');
      if (body.session.status !== 'submitted' && body.questions.length === 0) {
        setNotice('This saved examination has no questions and cannot be resumed. It remains in your results history.');
        setModuleChoice('results');
        return;
      }
      const storedAnswers = body.session.answers ?? {};
      autoSubmitAttempts.current = 0;
      autoSubmitLastAttemptAt.current = 0;
      setSession(body.session); setQuestions(body.questions);
      setAnswers(Object.fromEntries(Object.entries(storedAnswers).filter(([key]) => key !== '__reviewed')));
      setReviewed(Array.isArray(storedAnswers.__reviewed) ? storedAnswers.__reviewed : []);
      setSaveStatus('Saved');
      setResult(body.session.result ?? null); setIndex(0); setPendingSubmit(false); setSubmissionError(false);
      if (body.session.status === 'submitted') setModuleChoice('result');
      else {
        setRemaining(getTestSessionRemainingSeconds(body.session) ?? 0);
        setModuleChoice('exam');
      }
      setNotice('');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'This test could not be opened.'); }
    finally { setBusy(false); }
  };

  const retakeTest = () => {
    const previous = session?.config ?? {};
    setConfig((currentConfig) => ({
      ...currentConfig,
      subjectId: String(previous.subjectId ?? ''), subjectName: String(previous.subjectName ?? 'Custom subject'),
      chapterId: String(previous.chapterId ?? ''), chapterName: String(previous.chapterName ?? ''),
      topicId: String(previous.topicId ?? ''), topicName: String(previous.topicName ?? ''),
      mixedTopics: previous.mixedTopics === true, difficulty: String(previous.difficulty ?? 'medium'),
      count: Number(previous.count ?? 10), durationMinutes: Number(previous.durationMinutes ?? 15),
      language: String(previous.language ?? 'English'), personalization: Array.isArray(previous.personalization) ? previous.personalization as string[] : [],
    }));
    setCustomSubject(String(previous.subjectId ? '' : previous.subjectName ?? ''));
    setCustomChapter(String(previous.chapterName ?? '')); setCustomTopic(String(previous.topicName ?? '')); setCustomLanguage(String(previous.language ?? 'English'));
    setSession(null); setResult(null); setModuleChoice(session?.mode === 'verified' ? 'verified' : session?.mode === 'quick' ? 'quick' : 'ai');
  };

  const answerCurrent = (value: unknown) => {
    if (!current) return;
    setAnswers((previous) => ({ ...previous, [current.id]: value }));
  };
  const toggleMulti = (option: string) => {
    if (!current) return;
    const selected = Array.isArray(answers[current.id]) ? answers[current.id] as string[] : [];
    answerCurrent(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
  };
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

  if (activeModule === 'exam' && session) {
    return (
      <section className={styles.page}>
        <div className={styles.examShell}>
          <header className={styles.examTop}>
            <button className={styles.backButton} disabled={busy} onClick={async () => {
              if (!window.confirm('Leave this examination? Your saved answers will remain in your test history.')) return;
              setBusy(true);
              try {
                const response = await fetch(`/api/test-yourself/sessions/${session.id}`, {
                  method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ answers: { ...answers, __reviewed: reviewed } }),
                });
                const body = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(body.error || 'Your latest answers could not be saved. Stay in the exam and try again.');
                setModuleChoice('results');
                void load();
              } catch (error) {
                setNotice(error instanceof Error ? error.message : 'Your latest answers could not be saved.');
              } finally { setBusy(false); }
            }}><ArrowLeft size={17} /> Exit exam</button>
            <div><span className={styles.eyebrow}>Nerdlyy · EXAMINATION</span><h1>{String((session as unknown as { config?: { subjectName?: string } }).config?.subjectName || config.subjectName)} practice</h1></div>
            <div className={styles.timer} data-warning={remaining < 120}><Timer size={17} /><strong>{formatTime(remaining)}</strong></div>
          </header>
          <div className={styles.examProgress}><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
          <div className={styles.examLayout}>
            <section className={styles.questionPanel}>
              <div className={styles.questionMeta}><span>QUESTION {index + 1} OF {questions.length}</span><span>{current?.difficulty || 'Standard'} · {Number.isFinite(current?.marks) ? current?.marks : 1} mark{current?.marks === 1 ? '' : 's'}</span></div>
              <h2>{current?.question || 'Question unavailable'}</h2>
              {current?.type === 'mcq' || current?.type === 'true_false' ? (
                <div className={styles.answerOptions}>
                  {(current.type === 'true_false' ? ['True', 'False'] : current.options).map((option) => (
                    <button key={option} className={`${styles.option} ${answers[current.id] === (current.type === 'true_false' ? option === 'True' : option) ? styles.optionSelected : ''}`}
                      aria-pressed={answers[current.id] === (current.type === 'true_false' ? option === 'True' : option)}
                      onClick={() => answerCurrent(current.type === 'true_false' ? option === 'True' : option)}>
                      <span className={styles.optionDot} />{option}
                    </button>
                  ))}
                </div>
              ) : current?.type === 'multiple_select' ? (
                <div className={styles.answerOptions}>{current.options.map((option) => (
                  <button key={option} className={`${styles.option} ${Array.isArray(answers[current.id]) && (answers[current.id] as string[]).includes(option) ? styles.optionSelected : ''}`} aria-pressed={Array.isArray(answers[current.id]) && (answers[current.id] as string[]).includes(option)} onClick={() => toggleMulti(option)}>
                    <span className={styles.optionDot} />{option}
                  </button>
                ))}<p className={styles.helper}>Select every answer that applies.</p></div>
              ) : (
                <label className={styles.answerField}><span>{current?.type === 'numerical' ? 'Your numerical answer' : 'Your answer'}</span>
                  <textarea rows={4} value={String(answers[current?.id] ?? '')} onChange={(event) => answerCurrent(event.target.value)} placeholder="Type your answer…" /></label>
              )}
              <div className={styles.questionActions}>
                <button className={styles.secondaryButton} onClick={() => setReviewed((items) => items.includes(current.id) ? items.filter((id) => id !== current.id) : [...items, current.id])}>
                  <BookOpenCheck size={16} /> {reviewed.includes(current?.id || '') ? 'Remove review mark' : 'Mark for review'}
                </button>
                <span className={styles.saved}><Save size={14} /> {saveStatus}</span>
              </div>
              <div className={styles.examControls}>
                <button className={styles.secondaryButton} disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}><ChevronLeft size={17} /> Previous</button>
                {index < questions.length - 1
                  ? <button className={styles.primaryButton} onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}>Next question <ChevronRight size={17} /></button>
                  : <button className={styles.primaryButton} onClick={() => setNotice('Ready to submit? Use the Submit examination button in the question navigator.')}>Review answers <ArrowRight size={17} /></button>}
              </div>
            </section>
            <aside className={styles.questionNav}>
              <h3>Question navigator</h3><p>{Object.keys(answers).length} answered · {reviewed.length} for review</p>
              <div className={styles.questionGrid}>{questions.map((question, i) => (
                <button key={question.id} onClick={() => setIndex(i)} className={`${styles.questionNumber} ${index === i ? styles.numberActive : ''} ${answers[question.id] !== undefined ? styles.numberAnswered : ''} ${reviewed.includes(question.id) ? styles.numberReview : ''}`}>{i + 1}</button>
              ))}</div>
              <div className={styles.legend}><span><i className={styles.legendAnswered} /> Answered</span><span><i className={styles.legendReview} /> Review</span><span><i /> Not answered</span></div>
              <button className={styles.submitButton} disabled={pendingSubmit} onClick={() => { if (window.confirm('Submit this examination now? You cannot change answers afterwards.')) void submitTest(); }}>
                {pendingSubmit ? 'Submitting…' : submissionError ? 'Retry submission' : 'Submit examination'}
              </button>
            </aside>
          </div>
          {displayNotice ? <p className={styles.notice}>{displayNotice}</p> : null}
        </div>
      </section>
    );
  }

  if (activeModule === 'result' && result) {
    return <section className={styles.page}><div className={styles.content}>
      <button className={styles.backButton} onClick={() => { setModuleChoice('results'); void load(); }}><ArrowLeft size={16} /> Back to Test Yourself</button>
      <section className={styles.resultHero}><div className={styles.resultIcon}><FileCheck2 size={28} /></div><span className={styles.eyebrow}>EXAMINATION COMPLETE</span><h1>{result.score} <small>/ {result.maxScore}</small></h1><p>{result.accuracy}% accuracy · {result.correctCount} correct out of {result.totalCount} · {Math.ceil((result.timeTakenSeconds ?? 0) / 60)} min taken</p></section>
      <section className={styles.reviewList}><div className={styles.sectionHeading}><div><span className={styles.eyebrow}>ANSWER REVIEW</span><h2>Learn from every question</h2></div></div>
        {result.review.map((item, i) => <article className={styles.reviewCard} key={item.id}><div className={styles.reviewHeading}><span>Q{i + 1}</span><strong>{item.question}</strong><b data-correct={item.isCorrect}>{item.isCorrect ? 'Correct' : 'Review'}</b></div><p><strong>Your answer:</strong> {Array.isArray(item.studentAnswer) ? item.studentAnswer.join(', ') : String(item.studentAnswer ?? 'Not answered')}</p><p><strong>Correct answer:</strong> {Array.isArray(item.correctAnswer) ? item.correctAnswer.join(', ') : String(item.correctAnswer ?? 'Not available')}</p><p><strong>Marks:</strong> {item.earned} / {item.marks}</p>{item.options?.length ? <p><strong>Options:</strong> {item.options.join(' · ')}</p> : null}{item.rubric && Array.isArray(item.rubric.criteria) ? <p><strong>Grading rubric:</strong> {(item.rubric.criteria as string[]).join(' · ')}</p> : null}<p className={styles.explanation}>{item.explanation}</p></article>)}
      </section><div className={styles.heroActions}><button className={styles.primaryButton} onClick={retakeTest}><RotateCcw size={16} /> Retake this test</button><button className={styles.secondaryButton} onClick={() => { setModuleChoice('ai'); setSession(null); setResult(null); }}>Create another test <ArrowRight size={17} /></button></div>
    </div></section>;
  }

  const startModule = (id: string) => {
    setModuleChoice(id);
    if (id === 'results' || id === 'analytics') void load();
  };

  return (
    <section className={styles.page}>
      <div className={styles.content}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>TEST YOURSELF</span>
            <h1>Test what you know.</h1>
            <p>Create a practice test, take a verified assessment, or review your previous results.</p>
            {!needsSignIn && !loading ? <div className={styles.heroActions}><button className={styles.primaryButton} onClick={() => startModule('ai')}><BookOpenCheck size={17} /> Create a practice test</button><button className={styles.secondaryButton} onClick={() => startModule('verified')}><ShieldCheck size={17} /> Browse verified tests</button></div> : null}
          </div>
        </header>

        {!needsSignIn && !loading ? <section className={styles.moduleGrid} aria-label="Test Yourself modules">
          {modules.map(({ id, title, description, icon: Icon, accent }) => <button key={id} className={styles.moduleCard} data-motion="surface lift press" onClick={() => startModule(id)}>
            <span className={styles.moduleIcon} data-accent={accent}><Icon size={20} /></span><span className={styles.moduleTitle}>{title}</span><span className={styles.moduleDescription}>{description}</span><span className={styles.moduleArrow}><ArrowRight size={17} /></span>
          </button>)}
        </section> : null}

        {displayNotice ? <div className={styles.notice} role={needsSignIn ? 'alert' : 'status'}>{displayNotice}{needsSignIn ? <> <a href="/signin?next=%2Ftest-yourself">Sign in</a></> : null}</div> : null}
        {loading ? <div className={styles.loading}><LoaderCircle className={styles.spin} /> Loading your test space…</div> : null}
        {needsSignIn && !loading ? (
          <section className={styles.builder} aria-labelledby="test-yourself-signin-heading">
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.eyebrow}>YOUR TEST SPACE</span>
                <h2 id="test-yourself-signin-heading">Sign in to use Test Yourself</h2>
                <p>The test catalogue and saved results are account-protected. Sign in to choose a subject, start a quiz and keep your progress.</p>
              </div>
            </div>
            <a className={styles.primaryButton} href="/signin?next=%2Ftest-yourself">Sign in to continue</a>
          </section>
        ) : null}

        {!needsSignIn && !loading && (activeModule === 'ai' || activeModule === 'verified' || activeModule === 'quick') && (
          <section className={styles.builder}>
            <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>{activeModule === 'ai' ? 'PRACTICE BUILDER' : activeModule === 'verified' ? 'CURATED QUESTION BANK' : 'QUICK QUIZ'}</span><h2>{activeModule === 'ai' ? 'Create your practice test' : activeModule === 'verified' ? 'Choose a verified test' : 'Start a quick quiz'}</h2><p>{activeModule === 'verified' ? 'Only approved questions from Nerdlyy’s curated bank are used. If there are not enough questions, we will tell you.' : activeModule === 'quick' ? 'Pick a topic and jump into objective questions.' : 'Choose exactly what you want to practice. Custom subjects and topics are welcome.'}</p></div><span className={styles.modePill}>{activeModule === 'ai' ? 'AI PRACTICE' : activeModule === 'verified' ? 'VERIFIED' : 'QUICK QUIZ'}</span></div>
            <label className={styles.field}><span>Search catalog</span><input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} placeholder="Search subjects, chapters and topics…" /></label>
            {!loading && !needsSignIn && subjects.length === 0 ? <p className={styles.empty}>No subjects are currently published. Enter a custom subject for AI practice or ask an administrator to expand the catalog.</p> : null}
            <div className={styles.formGrid}>
              <label className={styles.field}><span>Subject</span><select value={config.subjectId} onChange={(e) => { const subject = subjects.find((item) => item.id === e.target.value); setConfig((c) => ({ ...c, subjectId: e.target.value, subjectName: subject?.name || '', chapterId: '', chapterName: '', topicId: '', topicName: '' })); setCustomSubject(''); setCustomChapter(''); setCustomTopic(''); setCustomSubtopic(''); setSubtopicId(''); }}><option value="">Select a subject</option>{subjectOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input aria-label="Custom subject" value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Or enter a custom subject…" /></label>
              <label className={styles.field}><span>Chapter <small>Optional</small></span><select value={config.chapterId} onChange={(e) => { const chapter = chapters.find((item) => item.id === e.target.value); setConfig((c) => ({ ...c, chapterId: e.target.value, chapterName: chapter?.name || '', topicId: '', topicName: '' })); setCustomChapter(''); setCustomTopic(''); setCustomSubtopic(''); setSubtopicId(''); }}><option value="">Any chapter</option>{subjectChapters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input aria-label="Custom chapter" value={customChapter} onChange={(e) => setCustomChapter(e.target.value)} placeholder="Or enter a custom chapter…" /></label>
              <label className={styles.field}><span>Topic <small>Optional</small></span><select value={config.topicId} onChange={(e) => { const topic = topics.find((item) => item.id === e.target.value); setConfig((c) => ({ ...c, topicId: e.target.value, topicName: topic?.name || '' })); setSubtopicId(''); setCustomSubtopic(''); setCustomTopic(''); }}><option value="">Any topic</option>{chapterTopics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input aria-label="Custom topic" value={customTopic} onChange={(e) => setCustomTopic(e.target.value)} placeholder="Or enter a custom topic…" /></label>
              <label className={styles.field}><span>Subtopic <small>Optional</small></span><select value={subtopicId} onChange={(e) => setSubtopicId(e.target.value)}><option value="">Any subtopic</option>{subtopics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input aria-label="Custom subtopic" value={customSubtopic} onChange={(e) => setCustomSubtopic(e.target.value)} placeholder="Or enter a custom subtopic…" /></label>
              <label className={styles.field}><span>Difficulty</span><select value={config.difficulty} onChange={(e) => setConfig((c) => ({ ...c, difficulty: e.target.value }))}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option><option value="mixed">Mixed difficulty</option></select></label>
              <label className={styles.field}><span>Questions</span><select value={config.count} onChange={(e) => setConfig((c) => ({ ...c, count: Number(e.target.value) }))}>{(activeModule === 'quick' ? [5, 10, 15] : [5, 10, 15, 20, 25, 30, 40, 50]).map((n) => <option key={n} value={n}>{n} questions</option>)}</select></label>
              <label className={styles.field}><span>Duration</span><select value={config.durationMinutes} onChange={(e) => setConfig((c) => ({ ...c, durationMinutes: Number(e.target.value) }))}>{[5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select></label>
              <label className={styles.field}><span>Language</span><select value={config.language} onChange={(e) => { setConfig((c) => ({ ...c, language: e.target.value })); setCustomLanguage(''); }}>{['English', 'Urdu', 'Arabic', 'French', 'Spanish'].map((n) => <option key={n}>{n}</option>)}</select><input aria-label="Custom language" value={customLanguage} onChange={(e) => setCustomLanguage(e.target.value)} placeholder="Or enter another language…" /></label>
            </div>
            <label className={styles.switchLine}><input type="checkbox" checked={config.mixedTopics} onChange={(e) => { setConfig((c) => ({ ...c, mixedTopics: e.target.checked, topicId: e.target.checked ? '' : c.topicId, topicName: e.target.checked ? '' : c.topicName })); if (e.target.checked) { setSubtopicId(''); setCustomTopic(''); setCustomSubtopic(''); } }} /><span><strong>Mixed-topic examination</strong><small>Combine questions across topics in this subject.</small></span></label>
            {activeModule === 'ai' ? <div className={styles.types}><span>Personalize with your previous results</span><div>{[['weak_topics','Focus on weak topics'],['mistakes','Practice past mistakes'],['revision','Revision test'],['increase_difficulty','Gradually increase difficulty']].map(([key,label]) => <label key={key}><input type="checkbox" checked={config.personalization.includes(key)} onChange={(e) => setConfig((c) => ({ ...c, personalization: e.target.checked ? [...c.personalization, key] : c.personalization.filter((x) => x !== key) }))} />{label}</label>)}</div></div> : null}
            {activeModule === 'ai' ? <div className={styles.types}><span>Question types</span><div>{Object.entries(typeLabels).map(([key, label]) => <label key={key}><input type="checkbox" checked={config.questionTypes.includes(key)} onChange={(e) => setConfig((c) => ({ ...c, questionTypes: e.target.checked ? [...c.questionTypes, key] : c.questionTypes.filter((x) => x !== key) }))} />{label}</label>)}</div></div> : null}
            {activeModule === 'ai' ? <p className={styles.bankNotice}><CircleHelp size={16} /> Generated questions can be inaccurate. Check important answers against your course material.</p> : null}
            {activeModule === 'verified' ? <p className={styles.bankNotice}><LockKeyhole size={16} /> Verified tests use approved questions only. AI will never fill gaps in the question bank.</p> : null}
            <div className={styles.builderFooter}>
              <span><Clock3 size={15} /> {config.count} questions · {config.durationMinutes} minutes</span>
              <span className={styles.startAction}>
                {startHint ? <small className={styles.startHint} id="test-start-hint">{startHint}</small> : null}
                <button className={styles.primaryButton} disabled={!canStartTest} aria-describedby={startHint ? 'test-start-hint' : undefined} onClick={() => void startTest(activeModule as 'ai' | 'verified' | 'quick')}>
                  {busy ? <><LoaderCircle className={styles.spin} size={17} /> Preparing…</> : <><Play size={17} /> Start {activeModule === 'quick' ? 'quick quiz' : 'examination'}</>}
                </button>
              </span>
            </div>
          </section>
        )}

        {!needsSignIn && !loading && (activeModule === 'results' || activeModule === 'analytics') && (
          <section className={styles.builder}>
            <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>{activeModule === 'results' ? 'YOUR EXAM HISTORY' : 'LEARNING INSIGHTS'}</span><h2>{activeModule === 'results' ? 'My results' : 'Performance analytics'}</h2><p>Your examination history is private to your account.</p></div><button className={styles.secondaryButton} onClick={() => void load()}><RotateCcw size={15} /> Refresh</button></div>
            <div className={styles.metricGrid}>
              {[['Tests attempted', analytics?.attempted ?? '—'], ['Average score', analytics ? `${analytics.averageScore}%` : '—'], ['Highest score', analytics ? `${analytics.highestScore}%` : '—'], ['Accuracy', analytics ? `${analytics.accuracy}%` : '—']].map(([label, value]) => <div className={styles.metric} key={String(label)}><span>{label}</span><strong>{value}</strong></div>)}
            </div>
            {activeModule === 'analytics' ? <div className={styles.performance}>
              {analytics?.subjectPerformance.length ? <><h3>Subject performance</h3>{analytics.subjectPerformance.map((item) => <div key={item.subject}><span>{item.subject}<small>{item.attempted} tests</small></span><strong>{item.score}%</strong><div><i style={{ width: `${item.score}%` }} /></div></div>)}</> : null}
              {analytics?.topicPerformance.length ? <><h3>Topics to strengthen</h3>{analytics.topicPerformance.slice(0, 8).map((item) => <div key={item.topic}><span>{item.topic}<small>{item.attempted} questions</small></span><strong>{item.accuracy}%</strong><div><i style={{ width: `${item.accuracy}%` }} /></div></div>)}</> : null}
              {!analytics?.subjectPerformance.length && !analytics?.topicPerformance.length ? <p className={styles.empty}>Complete a test to unlock subject-wise and topic-wise performance insights.</p> : null}
              {analytics?.scoreProgression.length ? <><h3>Score progression</h3><div className={styles.progression}>{analytics.scoreProgression.map((point, pointIndex) => <div key={point.date + pointIndex} title={point.subject + ' · ' + point.score + '%'}><span style={{ height: Math.max(5, point.score) + '%' }} /><small>{safeDisplayDate(point.date)}</small></div>)}</div></> : null}
            </div> : null}
            {activeModule === 'results' ? <div className={styles.history}>{recent.length ? recent.map((item) => <article key={String(item.id)}><span className={styles.historyIcon}><FileCheck2 size={17} /></span><div><strong>{String((item.config as Record<string, unknown>)?.subjectName || 'Practice test')}</strong><small>{String(item.mode)} · {safeDisplayDate(item.created_at)} · {Math.round(Number(item.time_taken_seconds || 0) / 60)} min</small></div><b>{item.status === 'submitted' ? `${Math.round(Number(item.score) / Math.max(1, Number(item.max_score)) * 100)}%` : 'In progress'}</b><button className={styles.secondaryButton} onClick={() => void openSession(String(item.id))}>{item.status === 'submitted' ? 'Review' : 'Resume'}</button></article>) : <p className={styles.empty}>No test attempts yet. Your completed tests will appear here.</p>}</div> : null}
          </section>
        )}

        {!needsSignIn && !loading ? <section className={styles.bottomInfo}><div><span className={styles.infoIcon}><CircleHelp size={18} /></span><div><strong>Don’t see your subject or topic?</strong><p>Enter a custom subject, chapter or topic above. The catalog is expandable and administrators can add more verified content.</p></div></div></section> : null}
      </div>
    </section>
  );
}
