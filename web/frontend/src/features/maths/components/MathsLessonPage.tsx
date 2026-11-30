'use client';

import { useEffect, useState } from 'react';
import { isTopicStudied, readStudyProgress, recordQuizAttempt, setTopicStudied } from '../../progress/studyProgress';
import Link from 'next/link';
import { ArrowRight, BookmarkCheck, CheckCircle2, FlaskConical } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { RichText } from '../../../components/ui/RichText';
import { mathsLessonVisuals } from '../../lessonVisualAssets';
import { playSfx } from '../../../lib/audio/sfx';
import {
  MATHS_LESSONS, MATHS_TOPIC_LIST, MATHS_TOPICS,
  mathsLabsForTopic, type MathsTopic,
} from '../mathsData';
import styles from './MathsLessonPage.module.css';

export function MathsLessonPage({ topicId }: { topicId: string }) {
  const topic = MATHS_TOPICS[topicId] as MathsTopic | undefined;
  const lesson = MATHS_LESSONS[topicId];
  const checks = lesson?.checks ?? [];
  const labs = mathsLabsForTopic(topicId);
  const lessonVisual = mathsLessonVisuals[topicId];
  const index = MATHS_TOPIC_LIST.findIndex((item) => item.id === topicId);
  const previous = index > 0 ? MATHS_TOPIC_LIST[index - 1] : null;
  const next = index >= 0 ? MATHS_TOPIC_LIST[index + 1] ?? null : null;
  const [completed, setCompleted] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('nerdlyy-maths-topic-' + topicId) === '1'
        || isTopicStudied(readStudyProgress(), 'maths', topicId);
    } catch { return false; }
  });
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem('nerdlyy-maths-topic-' + topicId) === '1'
        && !isTopicStudied(readStudyProgress(), 'maths', topicId)) {
        setTopicStudied('maths', topicId, true);
      }
    } catch { /* Existing per-topic progress can be unavailable in private browsing. */ }
  }, [topicId]);

  if (!topic) {
    return (
      <div className={styles.missing}>
        <h1>Lesson not found</h1>
        <p>This topic is not in the current Maths curriculum.</p>
        <ButtonLink to="/maths/curriculum">Back to Maths curriculum</ButtonLink>
      </div>
    );
  }

  const toggleCompleted = () => {
    const value = !completed;
    setCompleted(value);
    setTopicStudied('maths', topicId, value);
    try {
      window.localStorage.setItem('nerdlyy-maths-topic-' + topicId, value ? '1' : '0');
    } catch {
      // Local lesson tracking remains optional without browser storage.
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}>
          <Link href="/maths">Maths</Link><span>/</span>
          <Link href="/maths/curriculum">Curriculum</Link><span>/</span><span>{topic.num}</span>
        </div>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Maths · Lesson {topic.num ?? ''}</p>
            <h1><RichText value={topic.name} /></h1>
            <p><RichText value={topic.short} /></p>
            <div className={styles.badges}>
              <span>{topic.core ? 'Core syllabus' : 'Supplemental topic'}</span>
              <span>{labs.length} linked experiment{labs.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <Button variant={completed ? 'secondary' : 'primary'} onClick={toggleCompleted} icon={completed ? <BookmarkCheck size={16} /> : <CheckCircle2 size={16} />}>
            {completed ? 'Marked as studied' : 'Mark as studied'}
          </Button>
        </header>

        <div className={styles.layout}>
          <section className={styles.lesson}>
            <section className={styles.section}>
              <div className={styles.sectionHead}><span>01</span><h2>Learning objectives</h2></div>
              <p className={styles.sectionIntro}>By the end of this lesson, you should be able to:</p>
              <ul className={styles.objectives}>
                {(topic.objectives ?? []).map((item) => <li key={item}><CheckCircle2 size={16} /><span><RichText value={item} /></span></li>)}
              </ul>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}><span>02</span><h2>Lesson</h2></div>
              {lesson?.intro?.map((paragraph, i) => <p className={styles.richParagraph} key={'intro-' + i}><RichText value={paragraph} /></p>)}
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
              {(lesson?.sections ?? []).map((section, i) => (
                <div className={styles.lessonSection} key={section.heading}>
                  <h3><RichText value={section.heading} /></h3>
                  {section.body.map((paragraph, j) => <p className={styles.richParagraph} key={i + '-' + j}><RichText value={paragraph} /></p>)}
                </div>
              ))}
              {!lesson ? <p className={styles.richParagraph}>The objectives and equations are available for this topic. Extended notes are being prepared.</p> : null}
            </section>

            {lesson?.workedExample ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>03</span><h2>Worked example</h2></div>
                <div className={styles.example}>
                  <strong><RichText value={lesson.workedExample.problem} /></strong>
                  {lesson.workedExample.solution.map((step, i) => <p key={i}><RichText value={step} /></p>)}
                </div>
              </section>
            ) : null}

            {(topic.equations ?? []).length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>04</span><h2>Equations</h2></div>
                <div className={styles.equationList}>
                  {topic.equations?.map((equation) => (
                    <div className={styles.equation} key={equation.what}>
                      <span><RichText value={equation.what} /></span><strong><RichText value={equation.eq} /></strong>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {lesson?.keyPoints?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>05</span><h2>Key points</h2></div>
                <ul className={styles.keyPoints}>{lesson.keyPoints.map((point, i) => <li key={i}><RichText value={point} /></li>)}</ul>
              </section>
            ) : null}

            {lesson?.misconceptions?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>06</span><h2>Common misconceptions</h2></div>
                <div className={styles.misconceptions}>
                  {lesson.misconceptions.map((item, i) => (
                    <article key={i}>
                      <p className={styles.wrong}>Common mistake</p><p><RichText value={item.wrong} /></p>
                      <p className={styles.right}>Correct understanding</p><p><RichText value={item.right} /></p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {lesson?.checks?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>07</span><h2>Check your understanding</h2></div>
                <div className={styles.checks}>
                  {lesson.checks.map((check, i) => {
                    const selected = answers[i];
                    const answered = typeof selected === 'number';
                    const correct = selected === check.answer;
                    return (
                      <article className={styles.checkCard} key={i}>
                        <h3>{i + 1}. <RichText value={check.q} /></h3>
                        <div className={styles.options}>
                          {check.options.map((option, j) => (
                            <button
                              key={j}
                              type="button"
                              className={answered && selected === j ? (correct ? styles.optionCorrect : styles.optionWrong) : styles.option}
                              disabled={quizSubmitted}
                              onClick={() => {
                                playSfx(j === check.answer ? 'answerCorrect' : 'answerIncorrect', j === check.answer ? 0.22 : 0.17);
                                setAnswers((prev) => ({ ...prev, [i]: j }));
                              }}
                            >
                              <span>{String.fromCharCode(65 + j)}</span><RichText value={option} />
                            </button>
                          ))}
                        </div>
                        {answered ? <p className={correct ? styles.feedbackCorrect : styles.feedbackWrong}>{correct ? 'Correct. ' : 'Not quite. '}<RichText value={check.why ?? check.explain ?? ''} /></p> : null}
                      </article>
                    );
                  })}
                </div>
                <div className={styles.quizActions}>
                  <Button type="button" variant={quizSubmitted ? 'secondary' : 'primary'} disabled={quizSubmitted || Object.keys(answers).length !== checks.length} onClick={() => {
                    const score = checks.reduce((sum, check, index) => sum + (answers[index] === check.answer ? 1 : 0), 0);
                    recordQuizAttempt('maths-' + topicId, score, checks.length);
                    setQuizSubmitted(true);
                  }}>{quizSubmitted ? 'Result recorded' : 'Submit quiz result'}</Button>
                  {quizSubmitted ? <p className={styles.quizStatus}>Your best score is saved to your achievements.</p> : null}
                </div>
              </section>
            ) : null}

            {lesson?.faq?.length ? (
              <section className={styles.section}>
                <div className={styles.sectionHead}><span>08</span><h2>Frequently asked questions</h2></div>
                <div className={styles.faq}>
                  {lesson.faq.map((item) => <details key={item.q}><summary><RichText value={item.q} /></summary><p><RichText value={item.a} /></p></details>)}
                </div>
              </section>
            ) : null}

            <nav className={styles.lessonNav} aria-label="Lesson navigation">
              {previous ? <Link href={'/maths/lessons/' + previous.id}><small>Previous lesson</small><strong><RichText value={previous.name} /></strong></Link> : <span />}
              {next ? <Link href={'/maths/lessons/' + next.id}><small>Next lesson</small><strong><RichText value={next.name} /></strong><ArrowRight size={16} /></Link> : <span />}
            </nav>
          </section>

          <aside className={styles.aside}>
            <div className={styles.asideCard}>
              <div className={styles.asideTitle}><FlaskConical size={18} /><h2>Experiments</h2></div>
              {labs.length ? labs.map((lab) => (
                <Link className={styles.labLink} href={'/maths/labs/' + lab.id} key={lab.id}>
                  <span><RichText value={lab.name} /></span><ArrowRight size={15} /><small><RichText value={lab.sims} /></small>
                </Link>
              )) : <p className={styles.asideHint}>No dedicated lab is linked to this lesson yet.</p>}
              <ButtonLink to="/maths/labs" variant="secondary">Browse all 30 labs</ButtonLink>
            </div>
            <div className={styles.asideCard}>
              <h2>Prerequisites</h2>
              {(topic.prerequisites ?? []).length ? topic.prerequisites?.map((id) => {
                const prerequisite = MATHS_TOPICS[id];
                return prerequisite ? <Link className={styles.prereq} href={'/maths/lessons/' + id} key={id}><RichText value={prerequisite.name} /><ArrowRight size={14} /></Link> : null;
              }) : <p className={styles.asideHint}>This lesson has no prerequisite topics.</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
