'use client';

import { useEffect, useMemo, useState } from 'react';
import { recordQuizAttempt, setTopicStudied } from '../../progress/studyProgress';
import { completeVerifiedLesson, loadVerifiedLearningSummary } from '../../progress/verifiedLearning';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, Play, Terminal } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { NerdlyyGlyph } from '../../../components/ui/NerdlyyGlyph';
import { runPython, type PythonRunResult } from '../../ide/pythonEngine';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST, COMPUTER_TOPICS } from '../computerData';
import type { ComputerTopic } from '../computerData';
import { computerLessonVisuals } from '../../lessonVisualAssets';
import { playSfx } from '../../../lib/audio/sfx';
import { FocusQuickAdd } from '../../focus/FocusQuickAdd';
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
  const [completed, setCompleted] = useState(false);
  const [completionBusy, setCompletionBusy] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');
  const allChecksCorrect = checkQuestions.length > 0 && checkQuestions.every((question, index) => answers[index] === question.answer);

  useEffect(() => {
    let active = true;
    void loadVerifiedLearningSummary().then((summary) => {
      if (active) setCompleted(Boolean(summary?.completedLessons?.some((item) => item.subject === 'computer-science' && item.topicId === topicId)));
    });
    return () => { active = false; };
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

  const toggleComplete = async () => {
    if (completed || completionBusy || !quizSubmitted || !allChecksCorrect) return;
    setCompletionBusy(true);
    setCompletionMessage('Verifying your knowledge check…');
    const result = await completeVerifiedLesson('computer-science', topicId, answers);
    if (result.ok) {
      setCompleted(true);
      setTopicStudied('computer', topicId, true);
      setCompletionMessage('Lesson completion verified and saved to your account.');
    } else {
      setCompletionMessage(result.error || 'Lesson completion could not be verified.');
    }
    setCompletionBusy(false);
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}><Link href="/computer-science">Computer Science &amp; Entrepreneurship</Link><span>/</span><Link href="/computer/curriculum">Curriculum</Link><span>/</span><span>{topic.num}</span></div>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}><NerdlyyGlyph name="computer" size={14} /> {module?.name ?? 'Python'} · Lesson {topic.num}</p>
            <h1>{topic.name}</h1>
            <p>{topic.short}</p>
          </div>
          <FocusQuickAdd title={topic.name} subject='computer_science' resourceType='lesson' resourceId={topicId} resourceUrl={'/computer/lesson/' + topicId} />
          <Button variant={completed ? 'secondary' : 'primary'} onClick={() => void toggleComplete()} disabled={completed || completionBusy || !quizSubmitted || !allChecksCorrect} icon={<CheckCircle2 size={16} />}>{completed ? 'Lesson completed' : completionBusy ? 'Verifying…' : checkQuestions.length ? 'Complete lesson' : 'Use Test Yourself'}</Button>
        </header>
        {completionMessage ? <p role="status">{completionMessage}</p> : null}
        {topic.examStatus ? (
          <aside className={styles.examNotice} data-status={topic.examStatus} aria-label="PECTAA 2027 examination syllabus status">
            <div>
              <strong>
                {topic.examStatus === 'included' ? 'Included in the 2027 examination syllabus' : null}
                {topic.examStatus === 'reduced' ? 'Reduced · selected sections or exercises are removed' : null}
                {topic.examStatus === 'excluded' ? 'Additional learning · excluded from the 2027 examination' : null}
                {topic.examStatus === 'optional' ? 'Optional additional learning' : null}
                {topic.examStatus === 'prerequisite' ? 'Prerequisite knowledge' : null}
              </strong>
              <p>{topic.examNote}</p>
              {topic.sourceSection ? <small>{topic.sourceSection} · PECTAA Grade 11, 2026–27</small> : null}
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
              <div className={styles.asideTitle}><NerdlyyGlyph name="computer" size={18} /><h2>Practice this topic</h2></div>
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
