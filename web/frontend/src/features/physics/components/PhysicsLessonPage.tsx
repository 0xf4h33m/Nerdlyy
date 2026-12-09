'use client';

import { useEffect, useState } from 'react';
import { recordQuizAttempt, setTopicStudied } from '../../progress/studyProgress';
import { completeVerifiedLesson, loadVerifiedLearningSummary } from '../../progress/verifiedLearning';
import Link from 'next/link';
import { ArrowRight, BookmarkCheck, CheckCircle2 } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { NerdlyyGlyph } from '../../../components/ui/NerdlyyGlyph';
import { physicsLessonVisuals } from '../../lessonVisualAssets';
import { playSfx } from '../../../lib/audio/sfx';
import {
  PHYSICS_LESSONS, PHYSICS_TOPIC_LIST, PHYSICS_TOPICS,
  physicsLabsForTopic, type PhysicsTopic,
} from '../physicsData';
import { FocusQuickAdd } from '../../focus/FocusQuickAdd';
import styles from './PhysicsLessonPage.module.css';

function RichText({ value }: { value: string }) {
  return <span dangerouslySetInnerHTML={{ __html: value }} />;
}

export function PhysicsLessonPage({ topicId }: { topicId: string }) {
  const topic = PHYSICS_TOPICS[topicId] as PhysicsTopic | undefined;
  const lesson = PHYSICS_LESSONS[topicId];
  const checks = lesson?.checks ?? [];
  const labs = physicsLabsForTopic(topicId);
  const lessonVisual = physicsLessonVisuals[topicId];
  const index = PHYSICS_TOPIC_LIST.findIndex((item) => item.id === topicId);
  const previous = index > 0 ? PHYSICS_TOPIC_LIST[index - 1] : null;
  const next = index >= 0 ? PHYSICS_TOPIC_LIST[index + 1] ?? null : null;
  const [completed, setCompleted] = useState(false);
  const [completionBusy, setCompletionBusy] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const allChecksCorrect = checks.length > 0 && checks.every((check, index) => answers[index] === check.answer);

  useEffect(() => {
    let active = true;
    void loadVerifiedLearningSummary().then((summary) => {
      if (active) setCompleted(Boolean(summary?.completedLessons?.some((item) => item.subject === 'physics' && item.topicId === topicId)));
    });
    return () => { active = false; };
  }, [topicId]);



  if (!topic) {
    return (
      <div className={styles.missing}>
        <h1>Lesson not found</h1>
        <p>This topic is not in the current Physics curriculum.</p>
        <ButtonLink to="/physics/curriculum">Back to Physics curriculum</ButtonLink>
      </div>
    );
  }

  const toggleCompleted = async () => {
    if (completed || completionBusy || !quizSubmitted || !allChecksCorrect) return;
    setCompletionBusy(true);
    setCompletionMessage('Verifying your knowledge check…');
    const result = await completeVerifiedLesson('physics', topicId, answers);
    if (result.ok) {
      setCompleted(true);
      setTopicStudied('physics', topicId, true);
      setCompletionMessage('Lesson completion verified and saved to your account.');
    } else {
      setCompletionMessage(result.error || 'Lesson completion could not be verified.');
    }
    setCompletionBusy(false);
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}>
          <Link href="/physics">Physics</Link><span>/</span>
          <Link href="/physics/curriculum">Curriculum</Link><span>/</span><span>{topic.num}</span>
        </div>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}><NerdlyyGlyph name="physics" size={14} /> Physics · Lesson {topic.num ?? ''}</p>
            <h1>{topic.name}</h1>
            <p>{topic.short}</p>
            <div className={styles.badges}>
              <span>{topic.examStatus === 'excluded' ? 'Excluded · retained for learning' : topic.examStatus === 'reduced' ? 'Reduced examination content' : topic.examStatus === 'optional' ? 'Optional learning' : topic.examStatus === 'prerequisite' ? 'Prerequisite' : 'Included in syllabus'}</span>
              <span>{labs.length} linked experiment{labs.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <FocusQuickAdd title={topic.name} subject='physics' resourceType='lesson' resourceId={topicId} resourceUrl={'/physics/lessons/' + topicId} />
          <Button variant={completed ? 'secondary' : 'primary'} onClick={() => void toggleCompleted()} disabled={completed || completionBusy || !quizSubmitted || !allChecksCorrect} icon={completed ? <BookmarkCheck size={16} /> : <CheckCircle2 size={16} />}>
            {completed ? 'Lesson completed' : completionBusy ? 'Verifying…' : checks.length ? 'Complete lesson' : 'Use Test Yourself'}
          </Button>
        </header>
        {completionMessage ? <p role="status">{completionMessage}</p> : null}
        {topic.examStatus ? (
          <aside className={styles.examNotice} data-status={topic.examStatus} aria-label="PECTAA 2027 examination syllabus status">
            <strong>
              {topic.examStatus === 'included' ? 'Included in the 2027 examination syllabus' : null}
              {topic.examStatus === 'reduced' ? 'Reduced · selected sections or exercises are removed' : null}
              {topic.examStatus === 'excluded' ? 'Additional learning · excluded from the 2027 examination' : null}
              {topic.examStatus === 'optional' ? 'Optional additional learning' : null}
              {topic.examStatus === 'prerequisite' ? 'Prerequisite knowledge' : null}
            </strong>
            <p>{topic.examNote}</p>
            {topic.sourceSection ? <small>{topic.sourceSection} · PECTAA Grade 11, 2026–27</small> : null}
          </aside>
        ) : null}

        <div className={styles.layout}>
          <section className={styles.lesson}>
            <section className={styles.section}>
              <div className={styles.sectionHead}><span>01</span><h2>Learning objectives</h2></div>
              <p className={styles.sectionIntro}>By the end of this lesson, you should be able to:</p>
              <ul className={styles.objectives}>
                {(topic.objectives ?? []).map((item) => <li key={item}><CheckCircle2 size={16} /><span>{item}</span></li>)}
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
                  <h3>{section.heading}</h3>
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
                      <span>{equation.what}</span><strong><RichText value={equation.eq} /></strong>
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
                    recordQuizAttempt('physics-' + topicId, score, checks.length);
                    // A submitted knowledge check is the lesson's first
                    // measurable study event. Verified completion remains a
                    // separate, stricter achievement.
                    setTopicStudied('physics', topicId, true);
                    setQuizSubmitted(true);
                  }}>{quizSubmitted ? 'Result recorded' : 'Submit quiz result'}</Button>
                  {quizSubmitted ? <p className={styles.quizStatus}>Your quiz result is saved and this lesson now counts as studied. Complete every answer correctly to unlock verified lesson completion.</p> : null}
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
              {previous ? <Link href={'/physics/lessons/' + previous.id}><small>Previous lesson</small><strong>{previous.name}</strong></Link> : <span />}
              {next ? <Link href={'/physics/lessons/' + next.id}><small>Next lesson</small><strong>{next.name}</strong><ArrowRight size={16} /></Link> : <span />}
            </nav>
          </section>

          <aside className={styles.aside}>
            <div className={styles.asideCard}>
              <div className={styles.asideTitle}><NerdlyyGlyph name="labs" size={18} /><h2>Experiments</h2></div>
              {labs.length ? labs.map((lab) => (
                <Link className={styles.labLink} href={'/physics/labs/' + lab.id} key={lab.id}>
                  <span>{lab.name}</span><ArrowRight size={15} /><small>{lab.sims}</small>
                </Link>
              )) : <p className={styles.asideHint}>No dedicated lab is linked to this lesson yet.</p>}
              <ButtonLink to="/physics/labs" variant="secondary">Browse all 139 labs</ButtonLink>
            </div>
            <div className={styles.asideCard}>
              <h2>Prerequisites</h2>
              {(topic.prerequisites ?? []).length ? topic.prerequisites?.map((id) => {
                const prerequisite = PHYSICS_TOPICS[id];
                return prerequisite ? <Link className={styles.prereq} href={'/physics/lessons/' + id} key={id}>{prerequisite.name}<ArrowRight size={14} /></Link> : null;
              }) : <p className={styles.asideHint}>This lesson has no prerequisite topics.</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
