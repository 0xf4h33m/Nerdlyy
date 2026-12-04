'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, FlaskConical, Sparkles, Trophy, Users } from 'lucide-react';
import { hydrateStudyProgress, useStudyProgress } from '../../progress/studyProgress';
import styles from './LearningHomePulse.module.css';

function dateKey(date: Date): string {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

export function LearningHomePulse({ testAttempts }: { testAttempts: number | null }) {
  const progress = useStudyProgress();

  useEffect(() => {
    void hydrateStudyProgress();
  }, []);

  const week = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      return {
        key: dateKey(date),
        label: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
        count: Number(progress.activity?.[dateKey(date)] ?? 0),
      };
    });
  }, [progress.activity]);

  const weeklyInteractions = week.reduce((sum, day) => sum + day.count, 0);
  const activeDays = week.filter((day) => day.count > 0).length;
  const maxDay = Math.max(1, ...week.map((day) => day.count));
  const teacherLessons = Number(progress.events?.['ai-ask'] ?? 0);
  const localQuizAttempts = (progress.quizHistory?.length ?? 0) + (progress.csQuizHistory?.length ?? 0);
  const quizAttempts = testAttempts ?? localQuizAttempts;
  const physicsTopics = Object.keys(progress.topicsRead ?? {}).length;
  const mathsTopics = Object.keys(progress.mathsTopicsRead ?? {}).length;
  const computerTopics = Object.keys(progress.csTopicsRead ?? {}).length;
  const topicsStudied = physicsTopics + mathsTopics + computerTopics;
  const labsCompleted = Object.keys(progress.labsCompleted ?? {}).length;
  const achievements = Object.keys(progress.awards ?? {}).length;

  const strongestSubject = [
    { count: physicsTopics, href: '/physics/labs', name: 'Physics' },
    { count: mathsTopics, href: '/maths/labs', name: 'Mathematics' },
    { count: computerTopics, href: '/computer/labs', name: 'Computer Science' },
  ].sort((a, b) => b.count - a.count)[0];

  const nextStep = teacherLessons > 0 && quizAttempts === 0
    ? {
        eyebrow: 'Turn understanding into confidence',
        title: 'Check what you have learned',
        copy: 'Try a short practice session and see which ideas are sticking.',
        href: '/test-yourself',
        action: 'Practice now',
        icon: BookOpen,
      }
    : topicsStudied > 0 && labsCompleted === 0 && strongestSubject.count > 0
      ? {
          eyebrow: 'Take the next step',
          title: 'Explore a concept in the lab',
          copy: 'Move beyond the explanation and experiment with the idea yourself.',
          href: strongestSubject.href,
          action: 'Explore labs',
          icon: FlaskConical,
        }
      : labsCompleted > 0 || quizAttempts > 0
        ? {
            eyebrow: 'Keep your curiosity moving',
            title: 'Learn something new with Teacher',
            copy: 'Start a new classroom question and build on what you already know.',
            href: '/classroom',
            action: 'Open classroom',
            icon: Sparkles,
          }
        : {
            eyebrow: 'Your next discovery',
            title: 'Start with a question',
            copy: 'Ask Teacher about a concept, then explore its lesson and experiment.',
            href: '/classroom',
            action: 'Meet Teacher',
            icon: Sparkles,
          };

  const StepIcon = nextStep.icon;

  return (
    <section className={styles.hub} aria-label="Your personalised learning hub">
      <div className={styles.nextCard}>
        <div className={styles.eyebrow}><Sparkles size={14} aria-hidden="true" /> {nextStep.eyebrow}</div>
        <div className={styles.nextBody}>
          <span className={styles.iconWrap}><StepIcon size={21} aria-hidden="true" /></span>
          <div>
            <h2>{nextStep.title}</h2>
            <p>{nextStep.copy}</p>
          </div>
        </div>
        <Link className={styles.nextAction} href={nextStep.href}>{nextStep.action}<ArrowRight size={16} aria-hidden="true" /></Link>
        <div className={styles.quickLinks}>
          <Link href="/physics/labs">Physics labs</Link>
          <Link href="/maths/labs">Maths labs</Link>
          <Link href="/test-yourself">Practice</Link>
        </div>
      </div>

      <div className={styles.weekCard}>
        <div className={styles.weekHeading}>
          <div><span className={styles.weekEyebrow}>YOUR LEARNING RECAP</span><h2>This week</h2></div>
          <span className={styles.xp}><Sparkles size={13} aria-hidden="true" /> {Number(progress.xp ?? 0).toLocaleString()} XP</span>
        </div>
        <div className={styles.activityBars} role="img" aria-label={activeDays + ' active learning days and ' + weeklyInteractions + ' recorded learning actions in the last seven days'}>
          {week.map((day) => (
            <div className={styles.day} key={day.key} title={day.count + ' learning actions'}>
              <div className={styles.barTrack}><span className={day.count > 0 ? styles.barActive : styles.bar} style={{ height: (day.count ? Math.max(16, (day.count / maxDay) * 100) : 7) + '%' }} /></div>
              <small>{day.label}</small>
            </div>
          ))}
        </div>
        <div className={styles.recapStats}>
          <div><strong>{activeDays}/7</strong><span>Active days</span></div>
          <div><strong>{topicsStudied}</strong><span>Topics studied</span></div>
          <div><strong>{quizAttempts}</strong><span>Practice attempts</span></div>
          <div><strong>{achievements}</strong><span>Achievements</span></div>
        </div>
        <p className={styles.weekNote}>Your progress stays saved. Take breaks whenever you need them.</p>
      </div>

      <nav className={styles.communityLinks} aria-label="Learning community">
        <span>Keep learning together</span>
        <Link href="/connect"><Users size={15} aria-hidden="true" /> Share a discovery <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link href="/leaderboard"><Trophy size={15} aria-hidden="true" /> See learning rankings <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link href="/achievements">Your achievements <ArrowRight size={13} aria-hidden="true" /></Link>
      </nav>
    </section>
  );
}
