'use client';

import { useEffect, useState } from 'react';
import { Award, BookOpenCheck, CalendarDays, FlaskConical, Target, Zap } from 'lucide-react';
import { loadVerifiedLearningSummary } from '../../progress/verifiedLearning';
import styles from './AuthoritativeLearningOverview.module.css';

type Summary = {
  lessonsCompleted?: number;
  labsCompleted?: number;
  testsCompleted?: number;
  mastery?: Array<{ topicName?: string; mastery?: number; level?: string; subject?: string; evidenceCount?: number }>;
  achievements?: Array<{ key?: string; name?: string; awardedAt?: string }>;
  gamification?: { xp?: number; currentStreak?: number; bestStreak?: number } | null;
  weeklyActivity?: Array<{ day: string; count: number }>;
};

export function AuthoritativeLearningOverview() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    void loadVerifiedLearningSummary().then((data) => {
      if (!active) return;
      if (!data) { setUnavailable(true); return; }
      setSummary(data as Summary);
    });
    return () => { active = false; };
  }, []);

  if (unavailable) {
    return <section className={styles.card}><div className={styles.head}><Target size={18} /><h2>Verified learning progress</h2></div><p className={styles.muted}>Account-backed learning metrics are unavailable. Device-only progress is not presented as verified.</p></section>;
  }
  if (!summary) {
    return <section className={styles.card}><div className={styles.head}><Target size={18} /><h2>Verified learning progress</h2></div><p className={styles.muted}>Loading your account records…</p></section>;
  }

  const mastery = summary.mastery ?? [];
  const weak = mastery.filter((item) => item.evidenceCount && item.level !== 'mastered')
    .toSorted((a, b) => Number(a.mastery ?? 0) - Number(b.mastery ?? 0)).slice(0, 3);
  const recentDays = summary.weeklyActivity ?? [];

  return (
    <section className={styles.card} aria-labelledby="verified-learning-title">
      <div className={styles.head}><Target size={18} /><div><span>ACCOUNT-BACKED RECORDS</span><h2 id="verified-learning-title">Verified learning progress</h2></div></div>
      <div className={styles.stats}>
        <div><BookOpenCheck size={16} /><strong>{summary.lessonsCompleted ?? 0}</strong><span>Lessons</span></div>
        <div><FlaskConical size={16} /><strong>{summary.labsCompleted ?? 0}</strong><span>Validated labs</span></div>
        <div><Award size={16} /><strong>{summary.achievements?.length ?? 0}</strong><span>Achievements</span></div>
        <div><Zap size={16} /><strong>{Number(summary.gamification?.xp ?? 0).toLocaleString()}</strong><span>Verified XP</span></div>
      </div>
      <div className={styles.streak}><CalendarDays size={15} /><span>Learning streak</span><strong>{summary.gamification?.currentStreak ?? 0} days</strong><small>Best: {summary.gamification?.bestStreak ?? 0} days · {summary.testsCompleted ?? 0} server-graded tests</small></div>
      {weak.length ? <div className={styles.mastery}><h3>Topics to strengthen</h3>{weak.map((item) => <div key={String(item.subject) + ':' + String(item.topicName)}><span>{item.topicName || 'Curriculum topic'}</span><strong>{Math.round(Number(item.mastery ?? 0) * 100)}%</strong></div>)}</div> : <p className={styles.muted}>Complete verified assessments to build topic mastery records.</p>}
      {recentDays.length ? <p className={styles.muted}>Your last seven days include {recentDays.reduce((sum, item) => sum + item.count, 0)} recorded learning actions.</p> : null}
    </section>
  );
}
