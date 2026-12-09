'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Code2, Search, Terminal, XCircle } from 'lucide-react';
import { ButtonLink } from '../../../components/ui/Button';
import { NerdlyyGlyph } from '../../../components/ui/NerdlyyGlyph';
import { NerdlyyIDE, type IDEExternalRunResult } from '../../ide/components/NerdlyyIDE';
import { judgeChallenge } from '../../ide/pythonEngine';
import type { Challenge, EngineTestResult } from '../../engines/types';
import rawChallengeBank from '../../arena/data/cs-computer-public.json';
import { COMPUTER_MODULES } from '../computerData';
import {
  challengeProgressCounts,
  computerLabsSyncPayload,
  mergeSubjectProgress,
  readChallengeDrafts,
  readSubjectProgress,
  recordComputerChallengeAttempt,
  writeChallengeDrafts,
  writeSubjectProgress,
  type SubjectProgressDocument,
} from '../computerLabProgress';
import styles from './ComputerChallengeBank.module.css';

const challenges = (rawChallengeBank as unknown as { challenges: Challenge[] }).challenges;
const difficulties = ['all', 'starter', 'easy', 'medium', 'hard', 'extreme', 'brutal'] as const;
const challengeUnitByLegacyChapter: Record<string, string> = {
  'python-intro': 'unit-2-python-programming',
  'python-basics': 'unit-2-python-programming',
  'python-io-strings': 'unit-2-python-programming',
  'python-conditionals': 'unit-2-python-programming',
  'python-loops': 'unit-2-python-programming',
  'python-data-structures': 'unit-2-python-programming',
  'python-functions': 'unit-2-python-programming',
  'python-exceptions': 'unit-2-python-programming',
  'python-algorithms': 'unit-3-algorithms-problem-solving',
  'python-data-analysis': 'unit-5-data-analytics',
};

function unitForChallenge(chapterId: string): string | undefined {
  return challengeUnitByLegacyChapter[chapterId];
}
type ProgressFilter = 'all' | 'todo' | 'tried' | 'solved';

interface SubjectProgressResponse {
  progress?: SubjectProgressDocument;
  userId?: string;
  error?: string;
}

export function ComputerChallengeBank({ initialChallengeId }: { initialChallengeId?: string } = {}) {
  const [difficulty, setDifficulty] = useState('all');
  const [chapter, setChapter] = useState('all');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('all');
  const [query, setQuery] = useState('');
  const initialChallenge = challenges.find((item) => item.id === initialChallengeId) ?? challenges[0];
  const [selectedId, setSelectedId] = useState(initialChallenge?.id ?? '');
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<SubjectProgressDocument>({});
  const [progressReady, setProgressReady] = useState(false);
  const [syncUserId, setSyncUserId] = useState<string | null>(null);
  const [progressMessage, setProgressMessage] = useState('Loading saved progress…');
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [sourceRevision, setSourceRevision] = useState(0);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<EngineTestResult[]>([]);

  const counts = useMemo(() => challengeProgressCounts(progress), [progress]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((item) => {
      const record = progress.csChallenges?.[item.id];
      const attempted = (Number(record?.attempts) || 0) > 0;
      const solved = Boolean(record?.solved);
      return (difficulty === 'all' || item.difficulty === difficulty)
        && (chapter === 'all' || unitForChallenge(item.chapter ?? '') === chapter)
        && (progressFilter === 'all'
          || (progressFilter === 'solved' && solved)
          || (progressFilter === 'tried' && attempted)
          || (progressFilter === 'todo' && !attempted && !solved))
        && (!q || (item.title + ' ' + item.brief + ' ' + item.id + ' ' + (item.topics ?? []).join(' '))
          .toLowerCase().includes(q));
    });
  }, [difficulty, chapter, progressFilter, query, progress]);

  const selected = visible.find((item) => item.id === selectedId) ?? visible[0];
  const currentCode = selected
    ? (codeByChallenge[selected.id] ?? selected.starter ?? '')
    : '';

  // Restore the old local progress document and saved challenge drafts first.
  // Account sync then merges into it; the local copy remains usable offline.
  useEffect(() => {
    let mounted = true;
    const localProgress = readSubjectProgress();
    const localDrafts = readChallengeDrafts();
    queueMicrotask(() => {
      if (!mounted) return;
      setProgress(localProgress);
      setCodeByChallenge(localDrafts);
      setProgressReady(true);
      setProgressMessage('Progress is saved on this device.');
    });

    void fetch('/api/learning/subject-progress', { cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401) {
          if (mounted) setProgressMessage('Saved on this device. Sign in to sync across devices.');
          return;
        }
        if (!response.ok) throw new Error('Your account progress is temporarily unavailable.');
        const body = await response.json() as SubjectProgressResponse;
        if (!mounted) return;
        if (!body.userId) throw new Error('The account sync identity was not returned.');
        // Merge against the latest state, not just the snapshot taken before the
        // request. A learner may submit a challenge while account sync is in flight.
        setProgress((current) => mergeSubjectProgress(
          body.progress ?? {},
          mergeSubjectProgress(localProgress, current),
        ));
        setSyncUserId(body.userId);
        setProgressMessage('Your Computer Labs progress is synced to your account.');
      })
      .catch(() => {
        if (mounted) setProgressMessage('Cloud sync is unavailable. Your local progress is safe on this device.');
      });

    return () => { mounted = false; };
  }, []);

  // Drafts are keyed by challenge ID, so switching tasks never overwrites another task.
  useEffect(() => {
    if (progressReady) writeChallengeDrafts(codeByChallenge);
  }, [codeByChallenge, progressReady]);

  // Keep the legacy shared document current locally and merge its Computer fields to Supabase.
  useEffect(() => {
    if (!progressReady) return;
    writeSubjectProgress(progress);
    if (!syncUserId) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetch('/api/learning/subject-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expectedUserId: syncUserId,
          progress: computerLabsSyncPayload(progress),
        }),
      }).then(async (response) => {
        if (cancelled) return;
        if (response.status === 401 || response.status === 409) {
          setSyncUserId(null);
          setProgressMessage('Account changed. Refresh to safely resume progress sync.');
          return;
        }
        if (!response.ok) throw new Error('Progress could not be synced.');
        setProgressMessage('Progress saved on this device and synced to your account.');
      }).catch(() => {
        if (!cancelled) setProgressMessage('Saved locally. Cloud sync will retry when you return.');
      });
    }, 650);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [progress, progressReady, syncUserId]);

  const choose = (item: Challenge) => {
    setSelectedId(item.id);
    setResults([]);
    setHintOpen(false);
    setSolutionOpen(false);
  };

  const handleCodeChange = useCallback((code: string) => {
    if (!selected) return;
    setCodeByChallenge((previous) => ({ ...previous, [selected.id]: code }));
  }, [selected]);

  const recordAttempt = useCallback((challenge: Challenge, score: number, completed: boolean) => {
    setProgress((previous) => {
      const update = recordComputerChallengeAttempt(previous, challenge, score, completed);
      if (update.newlySolved) {
        setProgressMessage('Challenge solved. XP awarded once and progress saved.');
      } else if (completed) {
        setProgressMessage('Challenge already solved. Your new attempt has been recorded.');
      } else {
        setProgressMessage('Attempt recorded. Keep working through the failing tests.');
      }
      return update.document;
    });
  }, []);

  const run = useCallback(async (submittedCode: string): Promise<IDEExternalRunResult> => {
    if (!selected || running) {
      return { success: false, output: 'A test run is already in progress.', statusText: 'already running' };
    }

    setRunning(true);
    setResults([]);
    try {
      const nextResults = await judgeChallenge(selected, submittedCode);
      setResults(nextResults);
      const passed = nextResults.filter((item) => item.pass).length;
      const score = Math.round((passed / Math.max(nextResults.length, 1)) * 100);
      const completed = nextResults.length > 0 && passed === nextResults.length;
      recordAttempt(selected, score, completed);

      const report = nextResults.map((item) => (
        item.pass
          ? 'PASS  ' + item.name
          : [
            'FAIL  ' + (item.hidden ? 'Hidden test' : item.name),
            item.error ? '  ' + item.error : '',
            '  Expected: ' + item.expected,
            '  Got: ' + (item.got || '(empty)'),
          ].filter(Boolean).join('\n')
      )).join('\n');

      return {
        success: completed,
        output: passed + ' / ' + nextResults.length + ' tests passed\n\n' + report,
        statusText: passed + '/' + nextResults.length + ' tests passed',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const failure: EngineTestResult = {
        name: 'Python runtime',
        pass: false,
        got: '',
        expected: 'Successful execution',
        error: message,
        timedOut: false,
      };
      setResults([failure]);
      recordAttempt(selected, 0, false);
      return {
        success: false,
        output: 'Python runtime failed: ' + message,
        statusText: 'runtime failed',
      };
    } finally {
      setRunning(false);
    }
  }, [selected, running, recordAttempt]);

  const reset = useCallback(() => {
    if (selected) {
      setCodeByChallenge((previous) => ({ ...previous, [selected.id]: selected.starter ?? '' }));
    }
    setResults([]);
    setSolutionOpen(false);
    setSourceRevision((value) => value + 1);
  }, [selected]);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Computer Science and Entrepreneurship · Practice</p>
            {/* An indexable challenge URL should identify the selected exercise in its h1. */}
            <h1>{selected ? selected.title : 'Programming challenge bank'}</h1>
            <p>219 Python coding challenges, retained alongside the full PECTAA curriculum. Filter the existing Python challenge bank by its mapped textbook unit, run visible and hidden tests, and keep your solved record and code drafts.</p>
            <div className={styles.metrics}>
              <strong>219 <span>challenges</span></strong>
              <strong>6 <span>difficulty tiers</span></strong>
              <strong>{counts.solved} <span>solved</span></strong>
              <strong>{counts.attempted} <span>attempted</span></strong>
              <strong>{Number(progress.xp) || 0} <span>XP earned</span></strong>
            </div>
            <p className={styles.progressStatus} aria-live="polite">{progressMessage}</p>
          </div>
          <ButtonLink to="/ide" variant="secondary" icon={<Code2 size={16} />}>Open full IDE</ButtonLink>
        </header>

        <section className={styles.browser}>
          <aside className={styles.library}>
            <div className={styles.libraryTitle}>
              <div><NerdlyyGlyph name="computer" size={17} /><strong>Challenge library</strong></div>
              <span>{visible.length} / {challenges.length}</span>
            </div>
            <label className={styles.search}>
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search challenges or topics" />
            </label>
            <div className={styles.filters}>
              <label>
                Difficulty
                <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                  {difficulties.map((value) => <option key={value} value={value}>{value === 'all' ? 'All levels' : value[0].toUpperCase() + value.slice(1)}</option>)}
                </select>
              </label>
              <label>
                Textbook unit
                <select value={chapter} onChange={(event) => setChapter(event.target.value)}>
                  <option value="all">All textbook units</option>
                  {COMPUTER_MODULES.map((value) => <option value={value.id} key={value.id}>{value.name}</option>)}
                </select>
              </label>
            </div>
            <label className={styles.progressFilter}>
              Progress
              <select value={progressFilter} onChange={(event) => setProgressFilter(event.target.value as ProgressFilter)}>
                <option value="all">All challenges</option>
                <option value="todo">Not attempted</option>
                <option value="tried">Attempted</option>
                <option value="solved">Solved</option>
              </select>
            </label>
            <div className={styles.challengeList}>
              {visible.map((item) => {
                const record = progress.csChallenges?.[item.id];
                const solved = Boolean(record?.solved);
                const attempts = Number(record?.attempts) || 0;
                return (
                  <button
                    className={item.id === selected?.id ? styles.challengeActive : styles.challenge}
                    key={item.id}
                    type="button"
                    onClick={() => choose(item)}
                  >
                    <span className={styles.challengeNumber}>{String(item.num ?? '').padStart(3, '0')}</span>
                    <span className={styles.challengeText}>
                      <strong>{item.title}</strong>
                      <small>{item.difficulty} · {item.xp ?? 0} XP</small>
                      <small className={solved ? styles.solvedState : attempts > 0 ? styles.attemptState : styles.todoState}>
                        {solved ? '✓ Solved · ' + attempts + ' attempt' + (attempts === 1 ? '' : 's') : attempts > 0 ? attempts + ' attempt' + (attempts === 1 ? '' : 's') : 'Not attempted'}
                      </small>
                    </span>
                  </button>
                );
              })}
              {!visible.length ? <p className={styles.empty}>No challenges match those filters.</p> : null}
            </div>
          </aside>

          {selected ? (
            <section className={styles.workspace}>
              <div className={styles.workspaceHead}>
                <div>
                  <p className={styles.eyebrow}>{COMPUTER_MODULES.find((item) => item.id === unitForChallenge(selected.chapter ?? ''))?.name ?? 'Python'} · {selected.difficulty} · {selected.xp ?? 0} XP</p>
                  <h2>{selected.title}</h2>
                </div>
                <span>{selected.tests?.length ?? 0} tests</span>
              </div>
              <p className={styles.brief}>{selected.brief}</p>
              <div className={styles.guidance}>
                <button type="button" onClick={() => setHintOpen((value) => !value)}>{hintOpen ? 'Hide hint' : 'Show hint'}</button>
                {hintOpen ? <p>{selected.hint || 'Break the task into input, processing and output before writing code.'}</p> : null}
                <button type="button" className={styles.solutionToggle} onClick={() => setSolutionOpen((value) => !value)}>
                  {solutionOpen ? 'Hide reference solution' : 'Reveal reference solution'}
                </button>
              </div>
              <NerdlyyIDE
                key={selected.id + ':' + sourceRevision + ':' + (progressReady ? 'restored' : 'loading')}
                sourceKey={selected.id + ':' + sourceRevision}
                initialCode={currentCode}
                workspaceLabel={'Challenge · ' + selected.title}
                runLabel={running ? 'Running tests…' : 'Run against tests'}
                onCodeChange={handleCodeChange}
                onRunCode={run}
                onResetCode={reset}
              />
              {solutionOpen && selected.solution ? <pre className={styles.solution}>{selected.solution}</pre> : null}
              {results.length ? (
                <div className={styles.results} aria-live="polite">
                  <div className={styles.resultsHead}>
                    <Terminal size={16} />
                    <strong>{results.filter((result) => result.pass).length} / {results.length} tests passed</strong>
                  </div>
                  {results.map((result, index) => (
                    <article className={result.pass ? styles.testPass : styles.testFail} key={result.name + index}>
                      <div>
                        {result.pass ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                        <strong>{result.name}</strong>
                        <span>{result.hidden ? 'Hidden test' : result.pass ? 'Passed' : 'Failed'}</span>
                      </div>
                      {!result.pass ? (
                        <pre>{[result.error, 'Expected: ' + result.expected, 'Got: ' + (result.got || '(empty)')].filter(Boolean).join('\n')}</pre>
                      ) : null}
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          ) : (
            <section className={styles.workspace}><p className={styles.empty}>{visible.length ? 'Choose a challenge from the library.' : 'No coding challenges are mapped to this textbook unit yet. Explore its lessons from the Computer Science curriculum.'}</p></section>
          )}
        </section>
      </div>
    </div>
  );
}
