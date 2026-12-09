'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award, Activity, BookOpen, BookCopy, CalendarDays, Layers, FlaskConical, GraduationCap,
  Lightbulb, Medal, MessageCircle, Star, Target, Wrench,
} from 'lucide-react';
import {
  ACHIEVEMENT_DEFINITIONS,
  GAMIFICATION_LEVELS,
  type AchievementDefinition,
} from '../achievementDefinitions';
import { loadVerifiedLearningSummary } from '../../progress/verifiedLearning';
import styles from './AchievementsPage.module.css';

type AuthoritativeSummary = {
  lessonsCompleted?: number;
  labsCompleted?: number;
  testsCompleted?: number;
  gamification?: { xp?: number; currentStreak?: number; bestStreak?: number } | null;
  achievements?: Array<{ key: string; name: string; awardedAt: string }>;
  weeklyActivity?: Array<{ day: string; count: number }>;
  recentXp?: Array<{ amount: number; reason: string; createdAt: string }>;
};

const SERVER_ACHIEVEMENT_IDS = new Set([
  'first-lesson', 'five-lessons', 'first-mastery',
  'streak-3', 'streak-7', 'test-ace', 'three-subjects', 'xp-500',
]);

const ICONS = {
  book: BookOpen,
  books: BookCopy,
  flask: FlaskConical,
  medal: Medal,
  target: Target,
  flame: CalendarDays,
  graduation: GraduationCap,
  cards: Layers,
  lightbulb: Lightbulb,
  wrench: Wrench,
  sparkles: MessageCircle,
  zap: Activity,
  star: Star,
} satisfies Record<AchievementDefinition['icon'], typeof Award>;

function dateKey(date: Date): string {
  return date.getFullYear() + '-'
    + String(date.getMonth() + 1).padStart(2, '0') + '-'
    + String(date.getDate()).padStart(2, '0');
}

export function AchievementsPage() {
  const [summary, setSummary] = useState<AuthoritativeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    void loadVerifiedLearningSummary().then((value) => {
      if (!active) return;
      if (!value) setUnavailable(true);
      else setSummary(value as AuthoritativeSummary);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const xp = Math.max(0, Number(summary?.gamification?.xp) || 0);
  const levels = GAMIFICATION_LEVELS;
  const levelIndex = levels.reduce((current, item, index) => xp >= item.xp ? index : current, 0);
  const level = levels[levelIndex] ?? levels[0];
  const nextLevel = levels[levelIndex + 1];
  const levelProgress = nextLevel
    ? Math.min(100, Math.max(0, ((xp - level.xp) / (nextLevel.xp - level.xp)) * 100))
    : 100;

  const achievements = useMemo(() => ACHIEVEMENT_DEFINITIONS.filter((item) =>
    SERVER_ACHIEVEMENT_IDS.has(item.id) || Boolean(summary?.achievements?.some((award) => award.key === item.id))), [summary?.achievements]);
  const awards = useMemo(() => Object.fromEntries((summary?.achievements ?? []).map((item) => [item.key, Date.parse(item.awardedAt)])), [summary?.achievements]);
  const unlockedCount = achievements.filter((item) => Boolean(awards[item.id])).length;
  const heat = useMemo(() => {
    const activity = new Map((summary?.weeklyActivity ?? []).map((item) => [item.day, item.count]));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = dateKey(date);
      const count = activity.get(key) ?? 0;
      return { date: key, count, level: count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 7 ? 3 : 4 };
    });
  }, [summary?.weeklyActivity]);
  const recentXp = summary?.recentXp ?? [];

  return (
    <section className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <h1>Achievements</h1>
            <p>Only server-verified learning activity, assessment results and rewards unlock achievements here.</p>
          </div>
        </header>

        {unavailable ? <p className={styles.empty} role="status">Verified achievements are unavailable until the learning-system migration is applied. Local browser awards are intentionally not treated as proof.</p> : null}
        <p className={styles.empty}>Lab badges appear only after a lab produces a server-validated result. Device-synced lab claims do not unlock awards.</p>
        {loading ? <p className={styles.empty} role="status">Loading your verified learning record…</p> : null}

        <section className={styles.stats} aria-label="Verified learning statistics">
          <article className={styles.stat}><span>Verified experience points</span><strong>{summary ? xp.toLocaleString() : '—'}</strong></article>
          <article className={styles.stat}><span>Lessons completed</span><strong>{summary ? summary.lessonsCompleted ?? 0 : '—'}</strong></article>
          <article className={styles.stat}><span>Validated labs</span><strong>{summary ? summary.labsCompleted ?? 0 : '—'}</strong></article>
          <article className={styles.stat}><span>Learning streak</span><strong>{summary ? (summary.gamification?.currentStreak ?? 0) + ' days' : '—'}</strong><small>Best: {summary?.gamification?.bestStreak ?? 0} days</small></article>
        </section>

        <section className={styles.levelCard} aria-labelledby="level-title">
          <div className={styles.levelTop}>
            <div><h2 id="level-title">{level?.name ?? 'Curious Beginner'}</h2></div>
            <span className={styles.levelNumber}>LEVEL {levelIndex + 1}</span>
          </div>
          <div className={styles.progressTrack} role="progressbar" aria-label="Progress to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)}><span style={{ width: levelProgress + '%' }} /></div>
          <div className={styles.levelFoot}>
            <span>{summary ? xp.toLocaleString() + ' XP' : '—'}</span>
            {nextLevel ? <span>{summary ? Math.max(0, nextLevel.xp - xp).toLocaleString() + ' XP to ' + nextLevel.name : 'Awaiting verified XP'}</span> : <span>Maximum level reached</span>}
          </div>
        </section>

        <section className={styles.heatCard} aria-labelledby="activity-title">
          <div className={styles.sectionHead}><div><h2 id="activity-title">Your learning activity</h2></div><span>Last 7 days · account records</span></div>
          <div className={styles.heatGrid}>
            {heat.map((day) => <span key={day.date} className={styles['heat' + day.level]} title={day.date + ': ' + day.count + ' recorded learning actions'} aria-label={day.date + ': ' + day.count + ' recorded learning actions'} />)}
          </div>
          <div className={styles.heatLegend}><span>Less</span>{[0, 1, 2, 3, 4].map((value) => <i key={value} className={styles['heat' + value]} />)}<span>More</span></div>
        </section>

        <section className={styles.achievementSection} aria-labelledby="badges-title">
          <div className={styles.sectionHead}><div><h2 id="badges-title">Verified achievements</h2></div><span>{summary ? unlockedCount + ' of ' + achievements.length + ' unlocked' : '—'}</span></div>
          <div className={styles.badgeGrid}>
            {achievements.map((achievement) => {
              const unlockedAt = awards[achievement.id];
              const unlocked = Boolean(unlockedAt);
              const Icon = ICONS[achievement.icon];
              return (
                <article className={unlocked ? styles.badgeUnlocked : styles.badgeLocked} key={achievement.id} data-unlocked={unlocked}>
                  <span className={styles.badgeIcon}><Icon size={22} strokeWidth={1.7} /></span>
                  <div className={styles.badgeCopy}>
                    <span className={styles.badgeCategory}>{achievement.category}</span>
                    <h3>{achievement.name}</h3>
                    <p>{achievement.description}</p>
                    <small>{unlocked ? 'Verified ' + new Date(unlockedAt).toLocaleDateString() : summary ? 'Locked' : 'Not verified'}</small>
                  </div>
                  {unlocked ? <Award className={styles.badgeCheck} size={17} /> : null}
                </article>
              );
            })}
          </div>
        </section>

        <section className={styles.bottomGrid}>
          <div className={styles.recentCard}>
            <div className={styles.sectionHead}><div><h2>Recent verified XP</h2></div></div>
            {recentXp.length ? (
              <div className={styles.xpList}>
                {recentXp.map((item, index) => <div key={item.createdAt + ':' + index}><span>{item.reason}</span><strong>+{item.amount} XP</strong></div>)}
              </div>
            ) : <p className={styles.empty}>{summary ? 'No verified XP earned yet.' : 'Verified reward history is unavailable.'}</p>}
          </div>
          <div className={styles.nextCard}>
            <div className={styles.sectionHead}><div><h2>Next</h2></div></div>
            <Link href="/subjects">Subjects <span>→</span></Link>
            <Link href="/physics/labs">Physics labs <span>→</span></Link>
            <Link href="/computer/labs">Computer science labs <span>→</span></Link>
            <Link href="/friends#share-achievement">Share a verified achievement <span>→</span></Link>
          </div>
        </section>
      </div>
    </section>
  );
}
