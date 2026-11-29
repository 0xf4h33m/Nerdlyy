'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { ACHIEVEMENT_DEFINITIONS } from '../achievements/achievementDefinitions';

export type StudySubject = 'physics' | 'maths' | 'computer';

export interface StudyProgressDocument {
  [key: string]: unknown;
  topicsRead?: Record<string, number>;
  mathsTopicsRead?: Record<string, number>;
  csTopicsRead?: Record<string, number>;
  labsCompleted?: Record<string, number>;
  quizHistory?: Array<Record<string, unknown>>;
  csQuizHistory?: Array<Record<string, unknown>>;
  activity?: Record<string, number>;
  xp?: number;
  xpLog?: Array<{ n: number; reason: string; at: number }>;
  streak?: { current: number; best: number; lastDay: string };
  awards?: Record<string, number>;
  events?: Record<string, number>;
}

export const STUDY_PROGRESS_KEY = 'nerdlyy-progress-v1';
const CHANGE_EVENT = 'nerdlyy:progress-change';
const EMPTY_JSON = JSON.stringify({
  topicsRead: {}, mathsTopicsRead: {}, csTopicsRead: {}, labsCompleted: {},
  quizHistory: [], csQuizHistory: [], activity: {}, xp: 0, xpLog: [],
  streak: { current: 0, best: 0, lastDay: '' }, awards: {}, events: {},
});
let cloudSyncTimer: ReturnType<typeof setTimeout> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function defaults(value: unknown): StudyProgressDocument {
  const source = isRecord(value) ? value : {};
  return {
    ...source,
    topicsRead: isRecord(source.topicsRead) ? source.topicsRead as Record<string, number> : {},
    mathsTopicsRead: isRecord(source.mathsTopicsRead) ? source.mathsTopicsRead as Record<string, number> : {},
    csTopicsRead: isRecord(source.csTopicsRead) ? source.csTopicsRead as Record<string, number> : {},
    labsCompleted: isRecord(source.labsCompleted) ? source.labsCompleted as Record<string, number> : {},
    quizHistory: Array.isArray(source.quizHistory) ? source.quizHistory as Array<Record<string, unknown>> : [],
    csQuizHistory: Array.isArray(source.csQuizHistory) ? source.csQuizHistory as Array<Record<string, unknown>> : [],
    activity: isRecord(source.activity) ? source.activity as Record<string, number> : {},
    xp: Math.max(0, Number(source.xp) || 0),
    xpLog: Array.isArray(source.xpLog) ? source.xpLog as StudyProgressDocument['xpLog'] : [],
    streak: isRecord(source.streak)
      ? {
          current: Math.max(0, Number(source.streak.current) || 0),
          best: Math.max(0, Number(source.streak.best) || 0),
          lastDay: typeof source.streak.lastDay === 'string' ? source.streak.lastDay : '',
        }
      : { current: 0, best: 0, lastDay: '' },
    awards: isRecord(source.awards) ? source.awards as Record<string, number> : {},
    events: isRecord(source.events) ? source.events as Record<string, number> : {},
  };
}

function parseSnapshot(raw: string): StudyProgressDocument {
  try { return defaults(JSON.parse(raw) as unknown); }
  catch { return defaults({}); }
}

export function readStudyProgress(): StudyProgressDocument {
  if (typeof window === 'undefined') return defaults({});
  try { return parseSnapshot(window.localStorage.getItem(STUDY_PROGRESS_KEY) ?? EMPTY_JSON); }
  catch { return defaults({}); }
}

function dispatchProgressChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
}

function emitSnapshot() {
  if (typeof window === 'undefined') return EMPTY_JSON;
  try { return window.localStorage.getItem(STUDY_PROGRESS_KEY) ?? EMPTY_JSON; }
  catch { return EMPTY_JSON; }
}

function subscribe(onChange: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === STUDY_PROGRESS_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function useStudyProgress(): StudyProgressDocument {
  const snapshot = useSyncExternalStore(subscribe, emitSnapshot, () => EMPTY_JSON);
  return useMemo(() => parseSnapshot(snapshot), [snapshot]);
}

function localDay(date: Date): string {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function addXp(progress: StudyProgressDocument, amount: number, reason: string, at: number) {
  progress.xp = Math.max(0, Number(progress.xp) || 0) + amount;
  const log = Array.isArray(progress.xpLog) ? [...progress.xpLog] : [];
  log.push({ n: amount, reason, at });
  progress.xpLog = log.slice(-120);
}

function recordActivity(progress: StudyProgressDocument, kind: string, at: number) {
  const day = localDay(new Date(at));
  const activity = { ...(progress.activity ?? {}) };
  const firstToday = !activity[day];
  activity[day] = (Number(activity[day]) || 0) + 1;
  const days = Object.keys(activity).sort();
  while (days.length > 400) {
    const oldest = days.shift();
    if (oldest) delete activity[oldest];
  }
  progress.activity = activity;
  if (firstToday) addXp(progress, 10, 'Daily study bonus', at);

  const previous = progress.streak ?? { current: 0, best: 0, lastDay: '' };
  if (previous.lastDay !== day) {
    const yesterday = new Date(at);
    yesterday.setDate(yesterday.getDate() - 1);
    const current = previous.lastDay === localDay(yesterday) ? previous.current + 1 : 1;
    progress.streak = { current, best: Math.max(previous.best, current), lastDay: day };
  }
  progress.events = { ...(progress.events ?? {}), [kind]: (progress.events?.[kind] ?? 0) + 1 };
}

function mergeValues(current: unknown, incoming: unknown): unknown {
  if (Array.isArray(current) && Array.isArray(incoming)) {
    const merged = new Map<string, unknown>();
    for (const value of [...current, ...incoming]) {
      try { merged.set(JSON.stringify(value), value); } catch { /* ignore malformed values */ }
    }
    return [...merged.values()];
  }
  if (isRecord(current) && isRecord(incoming)) {
    const result: Record<string, unknown> = { ...current };
    for (const [key, value] of Object.entries(incoming)) result[key] = key in result ? mergeValues(result[key], value) : value;
    return result;
  }
  if (typeof current === 'number' && typeof incoming === 'number') return Math.max(current, incoming);
  if (typeof current === 'boolean' && typeof incoming === 'boolean') return current || incoming;
  return current ?? incoming;
}

export function mergeStudyProgress(current: StudyProgressDocument, incoming: StudyProgressDocument): StudyProgressDocument {
  return defaults(mergeValues(current, incoming));
}

function evaluateAchievements(progress: StudyProgressDocument): string[] {
  const awards = { ...(progress.awards ?? {}) };
  const newlyUnlocked: string[] = [];
  for (const definition of ACHIEVEMENT_DEFINITIONS) {
    if (!awards[definition.id] && definition.isUnlocked(progress)) {
      awards[definition.id] = Date.now();
      newlyUnlocked.push(definition.id);
    }
  }
  progress.awards = awards;
  return newlyUnlocked;
}

function writeLocal(progress: StudyProgressDocument, dispatch = true) {
  const newlyUnlocked = evaluateAchievements(progress);
  try { window.localStorage.setItem(STUDY_PROGRESS_KEY, JSON.stringify(progress)); }
  catch { /* Local progress remains available in memory for the current visit. */ }
  if (dispatch) dispatchProgressChange();
  if (newlyUnlocked.length) {
    window.dispatchEvent(new CustomEvent('nerdlyy:achievement-unlocked', { detail: { ids: newlyUnlocked } }));
  }
}

function scheduleCloudSync() {
  if (typeof window === 'undefined') return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(async () => {
    cloudSyncTimer = null;
    try {
      const authResponse = await fetch('/api/learning/subject-progress', { cache: 'no-store' });
      if (authResponse.status === 401 || !authResponse.ok) return;
      const authBody = await authResponse.json() as { userId?: string; progress?: StudyProgressDocument };
      if (!authBody.userId) return;
      const merged = mergeStudyProgress(defaults(authBody.progress), readStudyProgress());
      writeLocal(merged, true);
      await fetch('/api/learning/subject-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedUserId: authBody.userId, progress: merged }),
      });
    } catch {
      // Keep the offline-first copy; a later study action retries sync.
    }
  }, 850);
}

function commit(progress: StudyProgressDocument) {
  writeLocal(defaults(progress));
  scheduleCloudSync();
}

export function isTopicStudied(progress: StudyProgressDocument, subject: StudySubject, topicId: string): boolean {
  const key = subject === 'physics' ? 'topicsRead' : subject === 'maths' ? 'mathsTopicsRead' : 'csTopicsRead';
  return Boolean(recordValue(progress[key])[topicId]);
}

function recordValue(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

export function setTopicStudied(subject: StudySubject, topicId: string, studied: boolean): void {
  if (typeof window === 'undefined') return;
  const progress = readStudyProgress();
  const key = subject === 'physics' ? 'topicsRead' : subject === 'maths' ? 'mathsTopicsRead' : 'csTopicsRead';
  const topics = { ...recordValue(progress[key]) } as Record<string, number>;
  const alreadyStudied = Boolean(topics[topicId]);
  const paidKey = 'lesson:' + subject + ':' + topicId;
  const paid = { ...recordValue(progress.paidRewards) };

  if (studied) {
    if (alreadyStudied) return;
    const at = Date.now();
    topics[topicId] = at;
    if (!paid[paidKey]) {
      recordActivity(progress, subject + '-lesson', at);
      paid[paidKey] = 1;
      addXp(progress, 15, 'Lesson studied', at);
    }
  } else {
    if (!alreadyStudied) return;
    delete topics[topicId];
    // Preserve one-time XP eligibility when an older per-topic toggle is cleared.
    paid[paidKey] = 1;
  }

  progress[key] = topics;
  progress.paidRewards = paid;
  commit(progress);
}

export function recordStudyEvent(kind: string, amount = 1): void {
  if (typeof window === 'undefined' || !kind.trim()) return;
  const progress = readStudyProgress();
  const at = Date.now();
  const count = Math.max(1, Math.floor(Number(amount) || 1));
  for (let index = 0; index < count; index += 1) recordActivity(progress, kind, at + index);
  commit(progress);
}

export function recordQuizAttempt(id: string, score: number, total: number): void {
  if (typeof window === 'undefined' || !id.trim() || total <= 0) return;
  const progress = readStudyProgress();
  const now = Date.now();
  const safeScore = Math.max(0, Math.min(total, Math.round(score)));
  const history = Array.isArray(progress.quizHistory) ? [...progress.quizHistory] : [];
  const previousIndex = history.findIndex((item) => item.id === id);
  if (previousIndex >= 0) {
    const previous = history[previousIndex];
    history[previousIndex] = {
      ...previous,
      score: Math.max(Number(previous.score) || 0, safeScore),
      total,
      at: now,
    };
  } else {
    history.push({ id, score: safeScore, total, at: now });
  }
  progress.quizHistory = history.slice(-500);

  const paid = { ...recordValue(progress.paidRewards) };
  const paidKey = 'quiz:' + id;
  if (safeScore > 0 && !paid[paidKey]) {
    recordActivity(progress, 'quiz', now);
    addXp(progress, safeScore * 4, 'Quiz answers (' + safeScore + '/' + total + ')', now);
    paid[paidKey] = 1;
  }
  progress.paidRewards = paid;
  commit(progress);
}

export function evaluateExistingAchievements(): void {
  if (typeof window === 'undefined') return;
  const progress = readStudyProgress();
  const before = JSON.stringify(progress.awards ?? {});
  const newlyUnlocked = evaluateAchievements(progress);
  if (newlyUnlocked.length || before !== JSON.stringify(progress.awards ?? {})) writeLocal(progress, true);
}

export async function hydrateStudyProgress(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const response = await fetch('/api/learning/subject-progress', { cache: 'no-store' });
    if (response.status === 401 || !response.ok) return;
    const body = await response.json() as { userId?: string; progress?: StudyProgressDocument };
    if (!body.userId) return;
    const merged = mergeStudyProgress(defaults(body.progress), readStudyProgress());
    writeLocal(merged, true);
    await fetch('/api/learning/subject-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedUserId: body.userId, progress: merged }),
    });
  } catch {
    // Local progress remains available until cloud sync is reachable.
  }
}
