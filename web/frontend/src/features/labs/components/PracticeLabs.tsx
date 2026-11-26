'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Code2, Play, RotateCcw, XCircle } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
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

export function PracticeLabs() {
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_CHALLENGES[0].id);
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const item of PRACTICE_CHALLENGES) initial[item.id] = item.starterCode;
    return initial;
  });
  const [showHint, setShowHint] = useState(false);
  const [running, setRunning] = useState(false);
  const [outcomes, setOutcomes] = useState<TestCaseOutcome[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [progressMessage, setProgressMessage] = useState('Checking saved progress…');

  const activeChallenge: PracticeChallenge = useMemo(
    () => PRACTICE_CHALLENGES.find((c) => c.id === selectedId) ?? PRACTICE_CHALLENGES[0],
    [selectedId],
  );

  const currentCode = codeByChallenge[activeChallenge.id] ?? activeChallenge.starterCode;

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

  const handleRunTests = async () => {
    if (running) return;
    setRunning(true);
    try {
      const results = await evaluateChallenge(activeChallenge, currentCode);
      setOutcomes(results);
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
    } catch {
      setProgressMessage('The Python runner could not finish this attempt. Try again.');
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    setCodeByChallenge((prev) => ({
      ...prev,
      [activeChallenge.id]: activeChallenge.starterCode,
    }));
    setOutcomes([]);
  };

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
                using the local Pyodide runtime. Completion is saved as learning progress, not as a
                trusted competitive score.
              </p>
              <p className={styles.progressStatus} aria-live="polite">{progressMessage}</p>
            </div>
            <img className={styles.heroIllustration} src={labsFeatureAssets.practiceQuestion} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            <ButtonLink to="/studio" variant="secondary" icon={<Code2 aria-hidden="true" />}>
              Open Code Studio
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

              <textarea
                className={styles.editorBox}
                value={currentCode}
                onChange={(e) => setCodeByChallenge((prev) => ({
                  ...prev,
                  [activeChallenge.id]: e.target.value,
                }))}
                spellCheck={false}
                aria-label="Challenge Python solution editor"
              />

              <div className={styles.actionBar}>
                <Button
                  icon={<Play aria-hidden="true" />}
                  onClick={() => void handleRunTests()}
                  disabled={running}
                >
                  {running ? 'Judging tests…' : 'Run tests'}
                </Button>
                <Button variant="secondary" icon={<RotateCcw aria-hidden="true" />} onClick={handleReset}>
                  Reset starter
                </Button>
              </div>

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
                        <strong>{item.name}</strong>
                        <span>— {item.passed ? 'Passed' : 'Failed'}</span>
                      </div>
                      {!item.passed && (
                        <div style={{ marginTop: '0.35rem' }}>
                          <div>Expected: {item.expected}</div>
                          <div>Got: {item.got || '(empty)'}</div>
                          {item.error && <div>Error: {item.error}</div>}
                        </div>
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
