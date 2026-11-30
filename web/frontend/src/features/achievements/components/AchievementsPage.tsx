'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award, BookOpen, BookCopy, Layers, Flame, FlaskConical, GraduationCap,
  Lightbulb, Medal, Sparkles, Star, Target, Trophy, Wrench, Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_DEFINITIONS,
  GAMIFICATION_LEVELS,
  type AchievementDefinition,
} from '../achievementDefinitions';
import {
  evaluateExistingAchievements,
  hydrateStudyProgress,
  useStudyProgress,
} from '../../progress/studyProgress';
import styles from './AchievementsPage.module.css';

const ICONS = {
  book: BookOpen,
  books: BookCopy,
  flask: FlaskConical,
  medal: Medal,
  target: Target,
  flame: Flame,
  graduation: GraduationCap,
  cards: Layers,
  lightbulb: Lightbulb,
  wrench: Wrench,
  sparkles: Sparkles,
  zap: Zap,
  star: Star,
} satisfies Record<AchievementDefinition['icon'], typeof Award>;

function dateKey(date: Date): string {
  return date.getFullYear() + '-'
    + String(date.getMonth() + 1).padStart(2, '0') + '-'
    + String(date.getDate()).padStart(2, '0');
}

function studyCount(progress: ReturnType<typeof useStudyProgress>): number {
  return Object.values(progress.topicsRead ?? {}).filter(Boolean).length
    + Object.values(progress.mathsTopicsRead ?? {}).filter(Boolean).length
    + Object.values(progress.csTopicsRead ?? {}).filter(Boolean).length;
}

export function AchievementsPage() {
  const progress = useStudyProgress();
  const [unlockedNotice, setUnlockedNotice] = useState<string[]>([]);
  const xp = Math.max(0, Number(progress.xp) || 0);
  const levels = GAMIFICATION_LEVELS;
  const levelIndex = levels.reduce((current, item, index) => xp >= item.xp ? index : current, 0);
  const level = levels[levelIndex];
  const nextLevel = levels[levelIndex + 1];
  const levelProgress = nextLevel
    ? Math.min(100, Math.max(0, ((xp - level.xp) / (nextLevel.xp - level.xp)) * 100))
    : 100;
  const labsDone = Object.values(progress.labsCompleted ?? {}).filter(Boolean).length;
  const lessonsDone = studyCount(progress);
  const awards = progress.awards ?? {};
  const unlockedCount = ACHIEVEMENT_DEFINITIONS.filter((item) => Boolean(awards[item.id])).length;
  const heat = useMemo(() => {
    const activity = progress.activity ?? {};
    const days: Array<{ date: string; count: number; level: number }> = [];
    for (let offset = 27; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = dateKey(date);
      const count = Math.max(0, Number(activity[key]) || 0);
      days.push({ date: key, count, level: count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 12 ? 3 : 4 });
    }
    return days;
  }, [progress.activity]);
  const recentXp = Array.isArray(progress.xpLog) ? [...progress.xpLog].slice(-8).reverse() : [];

  useEffect(() => {
    void hydrateStudyProgress().finally(() => evaluateExistingAchievements());
    const onUnlocked = (event: Event) => {
      const detail = (event as CustomEvent<{ ids?: string[] }>).detail;
      setUnlockedNotice(detail?.ids ?? []);
    };
    window.addEventListener('nerdlyy:achievement-unlocked', onUnlocked);
    return () => window.removeEventListener('nerdlyy:achievement-unlocked', onUnlocked);
  }, []);

  const recentUnlocked = ACHIEVEMENT_DEFINITIONS.filter((item) => unlockedNotice.includes(item.id));

  return (
    <section className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Your learning milestones</p>
            <h1>Every step <span>counts.</span></h1>
            <p>Build knowledge one lesson, experiment and challenge at a time. Your progress is saved on this device and syncs to your account when you are signed in.</p>
          </div>
          <div className={styles.heroMark} aria-hidden="true"><Trophy size={42} strokeWidth={1.35} /><span>{unlockedCount}/{ACHIEVEMENT_DEFINITIONS.length}</span><small>UNLOCKED</small></div>
        </header>

        {recentUnlocked.length > 0 ? (
          <div className={styles.unlockNotice} role="status">
            <Sparkles size={18} />
            <div><strong>Achievement unlocked</strong><span>{recentUnlocked.map((item) => item.name).join(' · ')}</span></div>
            <button type="button" onClick={() => setUnlockedNotice([])} aria-label="Dismiss achievement notification">×</button>
          </div>
        ) : null}

        <section className={styles.stats} aria-label="Learning statistics">
          <article className={styles.stat}><span className={styles.statIcon}><Zap size={18} /></span><span>Experience points</span><strong>{xp.toLocaleString()}</strong><small>XP earned</small></article>
          <article className={styles.stat}><span className={styles.statIcon}><BookOpen size={18} /></span><span>Lessons studied</span><strong>{lessonsDone}</strong><small>Across all three subjects</small></article>
          <article className={styles.stat}><span className={styles.statIcon}><FlaskConical size={18} /></span><span>Experiments</span><strong>{labsDone}</strong><small>Completed Physics labs</small></article>
          <article className={styles.stat}><span className={styles.statIcon}><Flame size={18} /></span><span>Study streak</span><strong>{Number(progress.streak?.current) || 0} days</strong><small>Best: {Number(progress.streak?.best) || 0} days</small></article>
        </section>

        <section className={styles.levelCard} aria-labelledby="level-title">
          <div className={styles.levelTop}>
            <div><p className={styles.eyebrow}>Your current level</p><h2 id="level-title">{level.name}</h2></div>
            <span className={styles.levelNumber}>LEVEL {levelIndex + 1}</span>
          </div>
          <div className={styles.progressTrack} role="progressbar" aria-label="Progress to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)}><span style={{ width: levelProgress + '%' }} /></div>
          <div className={styles.levelFoot}>
            <span>{xp.toLocaleString()} XP</span>
            {nextLevel ? <span>{Math.max(0, nextLevel.xp - xp).toLocaleString()} XP to {nextLevel.name}</span> : <span>Maximum level reached</span>}
          </div>
        </section>

        <section className={styles.heatCard} aria-labelledby="activity-title">
          <div className={styles.sectionHead}><div><p className={styles.eyebrow}>Consistency</p><h2 id="activity-title">Your study activity</h2></div><span>Last 28 days</span></div>
          <div className={styles.heatGrid}>
            {heat.map((day) => <span key={day.date} className={styles['heat' + day.level]} title={day.date + ': ' + day.count + ' study actions'} aria-label={day.date + ': ' + day.count + ' study actions'} />)}
          </div>
          <div className={styles.heatLegend}><span>Less</span>{[0, 1, 2, 3, 4].map((value) => <i key={value} className={styles['heat' + value]} />)}<span>More</span></div>
        </section>

        <section className={styles.achievementSection} aria-labelledby="badges-title">
          <div className={styles.sectionHead}><div><p className={styles.eyebrow}>Milestone collection</p><h2 id="badges-title">Achievements</h2></div><span>{unlockedCount} of {ACHIEVEMENT_DEFINITIONS.length} unlocked</span></div>
          <div className={styles.badgeGrid}>
            {ACHIEVEMENT_DEFINITIONS.map((achievement) => {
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
                    <small>{unlocked ? 'Unlocked ' + new Date(unlockedAt).toLocaleDateString() : 'Locked · Keep learning'}</small>
                  </div>
                  {unlocked ? <Award className={styles.badgeCheck} size={17} /> : null}
                </article>
              );
            })}
          </div>
        </section>

        <section className={styles.bottomGrid}>
          <div className={styles.recentCard}>
            <div className={styles.sectionHead}><div><p className={styles.eyebrow}>Your activity</p><h2>Recent XP</h2></div></div>
            {recentXp.length ? (
              <div className={styles.xpList}>
                {recentXp.map((item, index) => <div key={String(item.at) + ':' + index}><span>{item.reason}</span><strong>+{item.n} XP</strong></div>)}
              </div>
            ) : <p className={styles.empty}>Your XP history will appear here as you study lessons, complete labs and practise.</p>}
          </div>
          <div className={styles.nextCard}>
            <div className={styles.sectionHead}><div><p className={styles.eyebrow}>Keep going</p><h2>Choose your next step</h2></div></div>
            <Link href="/subjects"><BookCopy size={17} /> Explore your subjects <span>→</span></Link>
            <Link href="/physics/labs"><FlaskConical size={17} /> Try a Physics experiment <span>→</span></Link>
            <Link href="/computer/labs"><GraduationCap size={17} /> Solve a coding challenge <span>→</span></Link>
          </div>
        </section>
      </div>
    </section>
  );
}
