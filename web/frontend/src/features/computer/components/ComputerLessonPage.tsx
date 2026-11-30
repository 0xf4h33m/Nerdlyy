'use client';

import { useEffect, useMemo, useState } from 'react';
import { isTopicStudied, readStudyProgress, recordQuizAttempt, setTopicStudied } from '../../progress/studyProgress';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, Code2, Play, Terminal } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { runPython, type PythonRunResult } from '../../ide/pythonEngine';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST, COMPUTER_TOPICS } from '../computerData';
import type { ComputerTopic } from '../computerData';
import { computerLessonVisuals } from '../../lessonVisualAssets';
import { playSfx } from '../../../lib/audio/sfx';
import styles from './ComputerLessonPage.module.css';

function RichText({ value }: { value: string }) {
  return <span dangerouslySetInnerHTML={{ __html: value }} />;
}

export function ComputerLessonPage({ topicId }: { topicId: string }) {
  const topic = COMPUTER_TOPICS[topicId] as ComputerTopic | undefined;
  const checkQuestions = topic?.check ?? [];
  const index = COMPUTER_TOPIC_LIST.findIndex((item) => item.id === topicId);
  const previous = index > 0 ? COMPUTER_TOPIC_LIST[index - 1] : null;
  const next = index >= 0 ? COMPUTER_TOPIC_LIST[index + 1] ?? null : null;
  const module = COMPUTER_MODULES.find((item) => item.id === topic?.module);
  const [outputs, setOutputs] = useState<Record<number, PythonRunResult>>({});
  const [running, setRunning] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [completed, setCompleted] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('nerdlyy-computer-topic-' + topicId) === '1'
        || isTopicStudied(readStudyProgress(), 'computer', topicId);
    } catch { return false; }
  });

  useEffect(() => {
    try {
      if (window.localStorage.getItem('nerdlyy-computer-topic-' + topicId) === '1'
        && !isTopicStudied(readStudyProgress(), 'computer', topicId)) {
        setTopicStudied('computer', topicId, true);
      }
    } catch { /* Existing per-topic progress can be unavailable in private browsing. */ }
  }, [topicId]);

  const examples = useMemo(() => topic?.codeExamples ?? [], [topic]);
  const lessonVisual = computerLessonVisuals[topicId];
  if (!topic) {
    return <div className={styles.missing}><h1>Lesson not found</h1><p>This lesson is not in the current Computer Science and Entrepreneurship curriculum.</p><ButtonLink to="/computer/curriculum">Back to curriculum</ButtonLink></div>;
  }

  const runExample = async (exampleIndex: number) => {
    const example = examples[exampleIndex];
    if (!example || running !== null) return;
    setRunning(exampleIndex);
    try {
      const result = await runPython(example.code, { stdin: example.stdin ?? '', timeoutMs: 8000 });
      setOutputs((prev) => ({ ...prev, [exampleIndex]: result }));
    } finally {
      setRunning(null);
    }
  };

  const toggleComplete = () => {
    const value = !completed;
    setCompleted(value);
    setTopicStudied('computer', topicId, value);
    try { window.localStorage.setItem('nerdlyy-computer-topic-' + topicId, value ? '1' : '0'); } catch { /* optional local progress */ }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}><Link href="/computer">Computer Science &amp; Entrepreneurship</Link><span>/</span><Link href="/computer/curriculum">Curriculum</Link><span>/</span><span>{topic.num}</span></div>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>{module?.name ?? 'Python'} · Lesson {topic.num}</p>
            <h1>{topic.name}</h1>
            <p>{topic.short}</p>
          </div>
          <Button variant={completed ? 'secondary' : 'primary'} onClick={toggleComplete} icon={<CheckCircle2 size={16} />}>{completed ? 'Studied' : 'Mark as studied'}</Button>
        </header>
        {topic.supplemental ? (
          <aside className={styles.examNotice} data-status="supplemental" aria-label="Supplemental learning content">
            <div>
              <strong>Supplemental enrichment</strong>
              <p>This lesson extends the core PECTAA textbook topics with additional practice. It is labelled separately so it is not confused with a numbered textbook section or a 2027 exam exclusion.</p>
              {topic.sourceSection ? <small>{topic.sourceSection}</small> : null}
            </div>
          </aside>
        ) : topic.examStatus ? (
          <aside className={styles.examNotice} data-status={topic.examStatus} aria-label="2027 board examination syllabus status">
            <div>
              <strong>{topic.examStatus === 'excluded' ? 'For learning · not included in the 2027 board exam' : 'Included in the 2027 board exam syllabus'}</strong>
              <p>{topic.examNote}</p>
              {topic.sourceSection ? <small>{topic.sourceSection} · PECTAA Smart Syllabus 2026–27</small> : null}
            </div>
          </aside>
        ) : null}

        <div className={styles.layout}>
          <section className={styles.main}>
            <section className={styles.section}>
              <div className={styles.sectionHead}><span>01</span><h2>Learning objectives</h2></div>
              <ul className={styles.objectives}>{(topic.objectives ?? []).map((item) => <li key={item}><CheckCircle2 size={16} />{item}</li>)}</ul>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}><span>02</span><h2>Lesson notes</h2></div>
              {(topic.notes ?? []).map((note, i) => <p className={styles.note} key={i}><RichText value={note} /></p>)}
              {lessonVisual ? (
                <figure className={styles.lessonVisual}>
                  <div className={lessonVisual.items.length > 1 ? styles.lessonVisualPair : styles.lessonVisualSingle}>
                    {lessonVisual.items.map((item) => (
                      <img key={item.src} src={item.src} alt={item.alt} loading="lazy" decoding="async" />
                    ))}
                  </div>
                  <figcaption>{lessonVisual.caption}</figcaption>
                </figure>
              ) : null}
            </section>

            {examples.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>03</span><h2>Worked code examples</h2></div>
                <div className={styles.examples}>
                  {examples.map((example, i) => {
                    const result = outputs[i];
                    return (
                      <article className={styles.example} key={example.title}>
                        <div className={styles.exampleHead}><div><h3>{example.title}</h3><p>{example.explain}</p></div><Button size="md" onClick={() => void runExample(i)} disabled={running !== null} icon={<Play size={15} />}>{running === i ? 'Running…' : 'Run code'}</Button></div>
                        <pre className={styles.code}><code>{example.code}</code></pre>
                        <div className={styles.output}>
                          <div><Terminal size={14} /> Output</div>
                          <pre>{result ? (result.output || result.error || '(no output)') : (example.output ?? 'Run the example to see the result.')}</pre>
                          {result?.error ? <p className={styles.error}>{result.error}</p> : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {topic.keyTerms?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>04</span><h2>Key terminology</h2></div>
                <div className={styles.terms}>{topic.keyTerms.map((term) => <article key={term.term}><strong>{term.term}</strong><p>{term.def}</p></article>)}</div>
              </section>
            ) : null}

            {topic.misconceptions?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>05</span><h2>Common misconceptions</h2></div>
                <div className={styles.misconceptions}>{topic.misconceptions.map((item, i) => <article key={i}><p className={styles.wrong}>Common mistake</p><p>{item.wrong}</p><p className={styles.right}>Correct understanding</p><p>{item.right}</p></article>)}</div>
              </section>
            ) : null}

            {topic.check?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>06</span><h2>Check your understanding</h2></div>
                <div className={styles.questions}>
                  {topic.check.map((question, i) => {
                    const selected = answers[i];
                    const answered = typeof selected === 'number';
                    const correct = selected === question.answer;
                    return (
                      <article key={i} className={styles.question}>
                        <h3>{i + 1}. {question.q}</h3>
                        <div className={styles.options}>
                          {question.options.map((option, j) => <button key={j} type="button" disabled={quizSubmitted} className={answered && selected === j ? (correct ? styles.correct : styles.incorrect) : styles.option} onClick={() => {
                              playSfx(j === question.answer ? 'answerCorrect' : 'answerIncorrect', j === question.answer ? 0.22 : 0.17);
                              setAnswers((prev) => ({ ...prev, [i]: j }));
                            }}><span>{String.fromCharCode(65 + j)}</span>{option}</button>)}
                        </div>
                        {answered ? <p className={correct ? styles.feedbackCorrect : styles.feedbackIncorrect}>{correct ? 'Correct. ' : 'Not quite. '}{question.explain}</p> : null}
                      </article>
                    );
                  })}
                </div>
                <div className={styles.quizActions}>
                  <Button type="button" variant={quizSubmitted ? 'secondary' : 'primary'} disabled={quizSubmitted || Object.keys(answers).length !== checkQuestions.length} onClick={() => {
                    const score = checkQuestions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
                    recordQuizAttempt('computer-' + topicId, score, checkQuestions.length);
                    setQuizSubmitted(true);
                  }}>{quizSubmitted ? 'Result recorded' : 'Submit quiz result'}</Button>
                  {quizSubmitted ? <p className={styles.quizStatus}>Your best score is saved to your achievements.</p> : null}
                </div>
              </section>
            ) : null}

            <nav className={styles.navigation} aria-label="Lesson navigation">
              {previous ? <Link href={'/computer/lesson/' + previous.id}><small>Previous lesson</small><strong><ArrowLeft size={15} />{previous.name}</strong></Link> : <span />}
              {next ? <Link href={'/computer/lesson/' + next.id}><small>Next lesson</small><strong>{next.name}<ArrowRight size={15} /></strong></Link> : <span />}
            </nav>
          </section>
          <aside className={styles.aside}>
            <div className={styles.asideCard}>
              <div className={styles.asideTitle}><Code2 size={18} /><h2>Practice this topic</h2></div>
              <p>Apply this lesson in a real Python environment. Open the IDE or solve a syllabus-aligned challenge.</p>
              <ButtonLink to="/ide" variant="primary">Open Python IDE</ButtonLink>
              <ButtonLink to="/computer/labs" variant="secondary">Browse challenges</ButtonLink>
            </div>
            <div className={styles.asideCard}>
              <h2>Prerequisites</h2>
              {(topic.prereqs ?? []).length ? topic.prereqs?.map((id) => {
                const prerequisite = COMPUTER_TOPICS[id];
                return prerequisite ? <Link className={styles.prerequisite} href={'/computer/lesson/' + id} key={id}>{prerequisite.name}<ArrowRight size={14} /></Link> : null;
              }) : <p>No prerequisite lessons.</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
