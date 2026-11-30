'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Code2, XCircle } from 'lucide-react';
import { ButtonLink } from '../../../components/ui/Button';
import { NerdlyyIDE, type IDEExternalRunOptions, type IDEExternalRunResult } from '../../ide/components/NerdlyyIDE';
import { DEFAULT_MAIN_FILE, type IDEFile, type IDEWorkspace } from '../../ide/ideData';
import {
  evaluateChallenge,
  PRACTICE_CHALLENGES,
  type PracticeChallenge,
  type TestCaseOutcome,
} from '../challengesData';
import { labsFeatureAssets } from '../../../assets/generated/feature-assets/labsAssets.generated';
import styles from './PracticeLabs.module.css';

interface ProgressRecord {
  feature: string;
  item_id: string;
  status: string;
}

const PRACTICE_DRAFTS_STORAGE_KEY = 'nerdlyy-practice-labs-drafts';

function createStarterWorkspace(challenge: PracticeChallenge): IDEWorkspace {
  const mainFile: IDEFile = {
    ...DEFAULT_MAIN_FILE,
    content: challenge.starterCode,
    stdin: challenge.tests[0]?.stdin ?? '',
  };
  return {
    files: [mainFile],
    activeFileId: mainFile.id,
    openTabIds: [mainFile.id],
  };
}

function isIDEFile(value: unknown): value is IDEFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as Partial<IDEFile>;
  return typeof file.id === 'string'
    && typeof file.name === 'string'
    && typeof file.content === 'string'
    && typeof file.stdin === 'string'
    && typeof file.updatedAt === 'string';
}

function restoreWorkspace(value: unknown): IDEWorkspace | null {
  if (!value || typeof value !== 'object') return null;
  const saved = value as Partial<IDEWorkspace>;
  if (!Array.isArray(saved.files)) return null;
  const files = saved.files.filter(isIDEFile);
  if (!files.length) return null;
  const fileIds = new Set(files.map((file) => file.id));
  const activeFileId = typeof saved.activeFileId === 'string' && fileIds.has(saved.activeFileId)
    ? saved.activeFileId
    : files[0].id;
  const openTabIds = Array.isArray(saved.openTabIds)
    ? saved.openTabIds.filter((id): id is string => typeof id === 'string' && fileIds.has(id))
    : [];
  return {
    files,
    activeFileId,
    openTabIds: openTabIds.length ? openTabIds : [activeFileId],
  };
}

export function PracticeLabs() {
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_CHALLENGES[0].id);
  const [workspaceByChallenge, setWorkspaceByChallenge] = useState<Record<string, IDEWorkspace>>(() => (
    Object.fromEntries(PRACTICE_CHALLENGES.map((challenge) => [
      challenge.id,
      createStarterWorkspace(challenge),
    ]))
  ));
  const [draftsLoaded, setDraftsLoaded] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [running, setRunning] = useState(false);
  const [outcomes, setOutcomes] = useState<TestCaseOutcome[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [sourceRevision, setSourceRevision] = useState(0);
  const [progressMessage, setProgressMessage] = useState('Checking saved progress…');

  const activeChallenge: PracticeChallenge = useMemo(
    () => PRACTICE_CHALLENGES.find((c) => c.id === selectedId) ?? PRACTICE_CHALLENGES[0],
    [selectedId],
  );

  const currentWorkspace = workspaceByChallenge[activeChallenge.id] ?? createStarterWorkspace(activeChallenge);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(PRACTICE_DRAFTS_STORAGE_KEY);
        const saved = raw ? JSON.parse(raw) as Record<string, unknown> : {};
        const restored: Record<string, IDEWorkspace> = {};
        for (const challenge of PRACTICE_CHALLENGES) {
          const draft = saved[challenge.id];
          if (typeof draft === 'string') {
            // Migrate earlier Labs drafts that stored only the main.py text.
            const starter = createStarterWorkspace(challenge);
            restored[challenge.id] = {
              ...starter,
              files: [{ ...starter.files[0], content: draft }],
            };
            continue;
          }
          const workspace = restoreWorkspace(draft);
          if (workspace) restored[challenge.id] = workspace;
        }
        setWorkspaceByChallenge((previous) => ({ ...previous, ...restored }));
      } catch {
        // Drafts remain available for the current session when storage is disabled.
      } finally {
        setDraftsLoaded(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!draftsLoaded) return;
    try {
      window.localStorage.setItem(PRACTICE_DRAFTS_STORAGE_KEY, JSON.stringify(workspaceByChallenge));
    } catch {
      // Drafts remain editable for this session when local storage is unavailable.
    }
  }, [workspaceByChallenge, draftsLoaded]);

  useEffect(() => {
    let mounted = true;
    void fetch('/api/learning/progress', { cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401) {
          if (mounted) setProgressMessage('Sign in to sync challenge progress across devices.');
          return;
        }
        if (!response.ok) throw new Error('Progress is temporarily unavailable.');
        const body = await response.json() as { progress?: ProgressRecord[] };
        if (!mounted) return;
        setCompletedIds((body.progress ?? [])
          .filter((item) => item.feature === 'practice_labs' && item.status === 'completed')
          .map((item) => item.item_id));
        setProgressMessage('Challenge progress is synced to your account.');
      })
      .catch(() => {
        if (mounted) setProgressMessage('Progress sync is unavailable; you can still practise locally.');
      });
    return () => { mounted = false; };
  }, []);

  const handleSelectChallenge = (id: string) => {
    setSelectedId(id);
    setShowHint(false);
    setOutcomes([]);
  };

  const handleWorkspaceChange = useCallback((workspace: IDEWorkspace) => {
    setWorkspaceByChallenge((previous) => ({
      ...previous,
      [activeChallenge.id]: workspace,
    }));
  }, [activeChallenge.id]);

  const handleRunTests = useCallback(async (
    submittedCode: string,
    options: IDEExternalRunOptions,
  ): Promise<IDEExternalRunResult> => {
    if (running) return { success: false, output: 'A test run is already in progress.', statusText: 'already running' };
    setRunning(true);
    try {
      const results = await evaluateChallenge(activeChallenge, submittedCode, options.timeoutMs);
      setOutcomes(results);
      if (results.some((item) => item.cancelled)) {
        const completedTests = results.filter((item) => !item.cancelled);
        setProgressMessage('Test run stopped. This partial attempt was not submitted.');
        return {
          success: false,
          output: `Test run stopped. ${completedTests.length} test(s) completed before cancellation.`,
          statusText: 'stopped by user',
        };
      }
      const passedCount = results.filter((item) => item.passed).length;
      const score = Math.round((passedCount / Math.max(results.length, 1)) * 100);
      const status = passedCount === results.length ? 'completed' : 'started';

      const response = await fetch('/api/learning/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feature: 'practice_labs',
          itemId: activeChallenge.id,
          status,
          score,
        }),
      });

      if (response.status === 401) {
        setProgressMessage('Tests ran locally. Sign in to sync challenge progress.');
      } else if (response.ok) {
        if (status === 'completed') {
          setCompletedIds((prev) => prev.includes(activeChallenge.id) ? prev : [...prev, activeChallenge.id]);
          setProgressMessage('All tests passed. Challenge completion saved.');
        } else {
          setProgressMessage('Attempt saved. Fix the failing tests and try again.');
        }
      } else {
        setProgressMessage('Tests ran locally, but progress could not be synced.');
      }

      const report = results.map((item) => {
        const label = item.hidden ? 'Hidden test' : item.name;
        if (item.passed) return `PASS  ${label}`;
        if (item.hidden) return `FAIL  ${label}\n  The hidden test did not pass. Review your edge cases and input handling.`;
        return [
          `FAIL  ${label}`,
          `  Expected: ${item.expected}`,
          `  Got: ${item.got || '(empty)'}`,
          item.error ? `  Error: ${item.error}` : '',
        ].filter(Boolean).join('\n');
      }).join('\n');

      return {
        success: passedCount === results.length,
        output: `${passedCount} / ${results.length} tests passed\n\n${report}`,
        statusText: `${passedCount}/${results.length} tests passed`,
      };
    } catch {
      setProgressMessage('The Python runner could not finish this attempt. Try again.');
      return { success: false, output: 'The Python runner could not finish this attempt. Try again.', statusText: 'runner failed' };
    } finally {
      setRunning(false);
    }
  }, [activeChallenge, running]);

  const handleReset = useCallback(() => {
    setWorkspaceByChallenge((previous) => ({
      ...previous,
      [activeChallenge.id]: createStarterWorkspace(activeChallenge),
    }));
    setOutcomes([]);
    setSourceRevision((value) => value + 1);
  }, [activeChallenge]);

  return (
    <div className={styles.labsPage}>
      <section className={styles.heroBand}>
        <img className={styles.surfaceArt} src={labsFeatureAssets.codeBraces} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.heroTop}>
            <div>
              <p className={styles.kicker}>Practice Labs</p>
              <h1 className={styles.title}>Graded Python exercises in your browser.</h1>
              <p className={styles.intro}>
                Write a solution for each task and run it against visible and edge-case inputs
                using the same bundled Python worker as the main IDE. Completion is saved as learning
                progress, not as a trusted competitive score.
              </p>
              <p className={styles.progressStatus} aria-live="polite">{progressMessage}</p>
            </div>
            <img className={styles.heroIllustration} src={labsFeatureAssets.practiceQuestion} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            <ButtonLink to="/ide" variant="secondary" icon={<Code2 aria-hidden="true" />}>
              Open Python IDE
            </ButtonLink>
          </div>

          <div className={styles.labsGrid}>
            <ul className={styles.challengeList} aria-label="Practice challenges">
              {PRACTICE_CHALLENGES.map((challenge) => {
                const isSelected = challenge.id === activeChallenge.id;
                const isCompleted = completedIds.includes(challenge.id);
                return (
                  <li key={challenge.id}>
                    <button
                      type="button"
                      className={styles.challengeItemBtn + (isSelected ? ' ' + styles.challengeItemBtnActive : '')}
                      onClick={() => handleSelectChallenge(challenge.id)}
                      disabled={running}
                    >
                      <strong>{challenge.title}</strong>
                      <div className={styles.challengeMetaRow}>
                        <span>{challenge.tier}</span>
                        <span>{isCompleted ? 'Completed' : challenge.xp + ' XP'}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <section className={styles.judgeCard} aria-label="Challenge workspace">
              <h2 className={styles.judgeTitle}>{activeChallenge.title}</h2>
              <p className={styles.judgeBrief}>{activeChallenge.brief}</p>
              {activeChallenge.id === 'easy-pass-check' && (
                <figure className={styles.challengeDiagram}>
                  <img
                    src={labsFeatureAssets.passFailFlow}
                    alt="Flowchart showing a score decision branching into pass and fail outcomes"
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>Decision flow · pass or fail</figcaption>
                </figure>
              )}

              <button
                type="button"
                className={styles.optionBtn}
                style={{ marginTop: '0.75rem' }}
                onClick={() => setShowHint((prev) => !prev)}
              >
                {showHint ? 'Hide hint' : 'Show hint'}
              </button>
              {showHint && <p className={styles.hintText}>{activeChallenge.hint}</p>}

              {!draftsLoaded ? (
                <div className={styles.editorLoading} role="status">Restoring your saved challenge draft…</div>
              ) : (
                <NerdlyyIDE
                  singleFileMode
                  arenaMode
                  key={`${activeChallenge.id}:${sourceRevision}`}
                  sourceKey={`${activeChallenge.id}:${sourceRevision}`}
                  initialWorkspace={currentWorkspace}
                  workspaceLabel={`Practice lab · ${activeChallenge.title}`}
                  runLabel="Run"
                  submitLabel={running ? 'Submitting…' : 'Submit solution'}
                  onWorkspaceChange={handleWorkspaceChange}
                  onSubmitCode={handleRunTests}
                  onResetCode={handleReset}
                />
              )}

              {outcomes.length > 0 && outcomes.every((item) => item.passed) && (
                <img
                  className={styles.successCheck}
                  src={labsFeatureAssets.successCheck}
                  alt=""
                  aria-hidden="true"
                />
              )}
              {outcomes.length > 0 && (
                <ul className={styles.resultsList} aria-live="polite">
                  {outcomes.map((item) => (
                    <li
                      key={item.name}
                      className={styles.resultRow + (item.passed ? ' ' + styles.resultPass : ' ' + styles.resultFail)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        {item.passed
                          ? <CheckCircle2 size={16} aria-hidden="true" />
                          : <XCircle size={16} aria-hidden="true" />}
                        <strong>{item.cancelled ? 'Run stopped' : item.hidden ? 'Hidden test' : item.name}</strong>
                        <span>— {item.cancelled ? 'Cancelled' : item.passed ? 'Passed' : 'Failed'}</span>
                      </div>
                      {!item.passed && !item.hidden && !item.cancelled && (
                        <div style={{ marginTop: '0.35rem' }}>
                          <div>Expected: {item.expected}</div>
                          <div>Got: {item.got || '(empty)'}</div>
                          {item.error && <div>Error: {item.error}</div>}
                        </div>
                      )}
                      {item.hidden && !item.passed && !item.cancelled && (
                        <p className={styles.hiddenTestNote}>Hidden test failed. Check boundary cases and unusual input values.</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
