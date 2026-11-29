'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Code2, Play } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { runPythonCode } from '../../ide/pythonRunner';
import { PYTHON_MODULES, PYTHON_TOPICS, type PythonTopic } from '../curriculumData';
import { pythonFeatureAssets } from '../../../assets/generated/feature-assets/pythonAssets.generated';
import styles from './PythonTrack.module.css';

interface ProgressRecord {
  feature: string;
  item_id: string;
  status: string;
}

export function PythonTrack() {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(PYTHON_MODULES[0].id);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(PYTHON_TOPICS[0].id);
  const [exampleOutput, setExampleOutput] = useState<string>('');
  const [runningExample, setRunningExample] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>([]);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [progressMessage, setProgressMessage] = useState('Checking saved progress…');

  const moduleTopics = useMemo(
    () => PYTHON_TOPICS.filter((t) => t.module === selectedModuleId),
    [selectedModuleId],
  );

  const activeTopic: PythonTopic = useMemo(() => {
    const found = moduleTopics.find((t) => t.id === selectedTopicId) ?? moduleTopics[0];
    return found ?? PYTHON_TOPICS[0];
  }, [moduleTopics, selectedTopicId]);

  const moduleVisuals: Record<string, { src: string; label: string; alt: string }> = {
    'python-intro': {
      src: pythonFeatureAssets.workedExample,
      label: 'A worked example',
      alt: 'Illustration of a guided worked example',
    },
    'python-basics': {
      src: pythonFeatureAssets.variableBox,
      label: 'Variables hold values',
      alt: 'Diagram showing a named variable storing a value',
    },
    'python-io-strings': {
      src: pythonFeatureAssets.arrayIndex,
      label: 'Zero-based indexing',
      alt: 'Diagram showing array positions beginning at index zero',
    },
    'python-conditionals': {
      src: pythonFeatureAssets.conditionalFlow,
      label: 'Decision flow',
      alt: 'If and else flowchart with two decision branches',
    },
    'python-loops': {
      src: pythonFeatureAssets.loopFlow,
      label: 'Loop flow',
      alt: 'For-loop flowchart with a repeated counting step',
    },
  };
  const activeVisual = moduleVisuals[activeTopic.module];
  const primaryExample = activeTopic.codeExamples[0];
  const checkQuestion = activeTopic.check[0];
  const activeTopicCompleted = completedTopicIds.includes(activeTopic.id);

  useEffect(() => {
    let mounted = true;
    void fetch('/api/learning/progress', { cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401) {
          if (mounted) setProgressMessage('Sign in to sync lesson progress across devices.');
          return;
        }
        if (!response.ok) throw new Error('Progress is temporarily unavailable.');
        const body = await response.json() as { progress?: ProgressRecord[] };
        if (!mounted) return;
        setCompletedTopicIds((body.progress ?? [])
          .filter((item) => item.feature === 'python_track' && item.status === 'completed')
          .map((item) => item.item_id));
        setProgressMessage('Lesson progress is synced to your account.');
      })
      .catch(() => {
        if (mounted) setProgressMessage('Progress sync is unavailable; you can continue learning locally.');
      })
      .finally(() => {
        if (mounted) setProgressLoaded(true);
      });
    return () => { mounted = false; };
  }, []);

  const saveProgress = useCallback(async (
    itemId: string,
    status: 'started' | 'completed',
    answerIndex?: number,
  ) => {
    try {
      const response = await fetch('/api/learning/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feature: 'python_track',
          itemId,
          status,
          score: status === 'completed' ? 100 : 0,
          ...(typeof answerIndex === 'number' ? { answerIndex } : {}),
        }),
      });
      if (response.status === 401) {
        setProgressMessage('Sign in to sync lesson progress across devices.');
        return;
      }
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || 'Progress could not be saved.');
      if (status === 'completed') {
        setCompletedTopicIds((prev) => prev.includes(itemId) ? prev : [...prev, itemId]);
      }
      setProgressMessage('Lesson progress saved.');
    } catch {
      setProgressMessage('Progress sync failed. Your lesson is still available locally.');
    }
  }, []);

  const handleSelectModule = (modId: string) => {
    setSelectedModuleId(modId);
    const firstTopic = PYTHON_TOPICS.find((t) => t.module === modId);
    if (firstTopic) {
      setSelectedTopicId(firstTopic.id);
      if (progressLoaded) void saveProgress(firstTopic.id, 'started');
    }
    setExampleOutput('');
    setSelectedOption(null);
  };

  const handleRunExample = async () => {
    if (!primaryExample || runningExample) return;
    setRunningExample(true);
    setExampleOutput('');
    try {
      const result = await runPythonCode(primaryExample.code, {
        stdin: primaryExample.stdin ?? '',
        timeoutMs: 6000,
      });
      const output = result.output.trim();
      setExampleOutput(output || result.error || (result.ok
        ? 'The program finished without producing output.'
        : 'The program could not be completed. Please try again.'));
    } catch (error) {
      setExampleOutput(error instanceof Error ? error.message : 'The Python example could not be run.');
    } finally {
      setRunningExample(false);
    }
  };

  const handleSelectOption = (index: number) => {
    setSelectedOption(index);
    if (index === checkQuestion.answer) {
      void saveProgress(activeTopic.id, 'completed', index);
    }
  };

  return (
    <div className={styles.trackPage}>
      <section className={styles.heroStrip}>
        <img className={styles.surfaceArt} src={pythonFeatureAssets.mistSurface} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.heroRow}>
            <div>
              <p className={styles.kicker}>Python Track</p>
              <h1 className={styles.title}>Structured Python lessons with runnable code.</h1>
              <p className={styles.intro}>
                Move module by module through core Python concepts, test worked examples in the
                browser, and verify understanding before jumping into Practice Labs.
              </p>
              <p className={styles.progressStatus} aria-live="polite">{progressMessage}</p>
            </div>
            <div className={styles.actions}>
              <ButtonLink to="/labs" icon={<ArrowRight aria-hidden="true" />}>
                Open Practice Labs
              </ButtonLink>
              <ButtonLink to="/ide" variant="secondary" icon={<Code2 aria-hidden="true" />}>
                Python IDE
              </ButtonLink>
            </div>
          </div>

          <div className={styles.layoutGrid}>
            <aside className={styles.moduleSidebar} aria-label="Python modules">
              <h2 className={styles.sidebarHeading}>Modules</h2>
              <ul className={styles.moduleList}>
                {PYTHON_MODULES.map((mod) => {
                  const active = mod.id === selectedModuleId;
                  const moduleTopicsForItem = PYTHON_TOPICS.filter((topic) => topic.module === mod.id);
                  const moduleCompleted = moduleTopicsForItem.length > 0
                    && moduleTopicsForItem.every((topic) => completedTopicIds.includes(topic.id));
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        className={styles.moduleBtn + (active ? ' ' + styles.moduleBtnActive : '')}
                        onClick={() => handleSelectModule(mod.id)}
                      >
                        <span className={styles.moduleTitle}>
                          {mod.num}. {mod.name}{moduleCompleted ? ' · Complete' : ''}
                        </span>
                        <span className={styles.moduleBlurb}>{mod.blurb}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <article className={styles.lessonCard}>
              <p className={styles.lessonMeta}>
                Lesson {activeTopic.num} · {activeTopic.module}
                {activeTopicCompleted ? ' · Completed' : ''}
              </p>
              <h2 className={styles.lessonTitle}>{activeTopic.name}</h2>
              <p className={styles.lessonShort}>{activeTopic.short}</p>
              {activeVisual && (
                <figure className={styles.conceptVisual}>
                  <img src={activeVisual.src} alt={activeVisual.alt} loading="lazy" decoding="async" />
                  <figcaption>{activeVisual.label}</figcaption>
                </figure>
              )}

              <h3 className={styles.sectionHeading}>Objectives</h3>
              <ul className={styles.bulletList}>
                {activeTopic.objectives.map((obj) => <li key={obj}>{obj}</li>)}
              </ul>

              <h3 className={styles.sectionHeading}>Core Notes</h3>
              <ul className={styles.bulletList}>
                {activeTopic.notes.map((note) => <li key={note}>{note}</li>)}
              </ul>

              {primaryExample && (
                <>
                  <h3 className={styles.sectionHeading}>Worked Example: {primaryExample.title}</h3>
                  <div
                    className={styles.exampleBox}
                    style={{
                      backgroundImage: `linear-gradient(125deg, rgba(255, 255, 255, 0.9), rgba(237, 243, 252, 0.88)), url("${pythonFeatureAssets.graphPaper}")`,
                      backgroundSize: 'auto, 420px auto',
                    }}
                  >
                    <Button
                      size="md"
                      icon={<Play aria-hidden="true" />}
                      onClick={() => void handleRunExample()}
                      disabled={runningExample}
                    >
                      {runningExample ? 'Running example…' : 'Run example'}
                    </Button>
                    <pre className={styles.codeBlock}>{primaryExample.code}</pre>
                    {exampleOutput ? (
                      <pre className={styles.runOutput}>{exampleOutput}</pre>
                    ) : (
                      <p className={styles.lessonShort}>{primaryExample.explain}</p>
                    )}
                  </div>
                </>
              )}

              {checkQuestion && (
                <>
                  <h3 className={styles.sectionHeading}>Concept Check</h3>
                  <p className={styles.lessonShort}>{checkQuestion.q}</p>
                  <div className={styles.checkOptions}>
                    {checkQuestion.options.map((option, idx) => {
                      const chosen = selectedOption === idx;
                      return (
                        <button
                          key={option}
                          type="button"
                          className={styles.optionBtn + (chosen ? ' ' + styles.optionBtnSelected : '')}
                          onClick={() => handleSelectOption(idx)}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  {selectedOption !== null && (
                    <p className={styles.explainNote}>
                      {selectedOption === checkQuestion.answer ? 'Correct. ' : 'Not quite. '}
                      {checkQuestion.explain}
                    </p>
                  )}
                </>
              )}
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
