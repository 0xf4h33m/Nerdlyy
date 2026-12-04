export type CurriculumSubject = 'physics' | 'mathematics' | 'computer-science';

type VerifiedLesson = { subject: CurriculumSubject; topicId: string };
type LearningSummary = {
  completedLessons?: VerifiedLesson[];
  mastery?: Array<Record<string, unknown>>;
  achievements?: Array<Record<string, unknown>>;
  gamification?: { xp?: number; currentStreak?: number; bestStreak?: number } | null;
  weeklyActivity?: Array<{ day: string; count: number }>;
  recentXp?: Array<{ amount: number; reason: string; createdAt: string }>;
};

export async function loadVerifiedLearningSummary(): Promise<LearningSummary | null> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const response = await fetch('/api/learning/summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timezone }),
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const body = await response.json() as { summary?: LearningSummary };
  return body.summary ?? null;
}

export async function completeVerifiedLesson(
  subject: CurriculumSubject,
  topicId: string,
  answers: Record<number, number>,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch('/api/learning/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject,
        topicId,
        answers,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      }),
    });
    const body = await response.json() as { error?: string };
    return response.ok ? { ok: true } : { ok: false, error: body.error || 'Lesson completion could not be verified.' };
  } catch {
    return { ok: false, error: 'Network unavailable. Your lesson has not been marked complete.' };
  }
}
