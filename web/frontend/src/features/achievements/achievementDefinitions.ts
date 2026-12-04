import type { StudyProgressDocument } from '../progress/studyProgress';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: 'lessons' | 'labs' | 'quizzes' | 'consistency' | 'exploration' | 'xp';
  icon: 'book' | 'books' | 'flask' | 'medal' | 'target' | 'flame' | 'graduation' | 'cards' | 'lightbulb' | 'wrench' | 'sparkles' | 'zap' | 'star';
  isUnlocked: (progress: StudyProgressDocument) => boolean;
}

const THREE_D_LAB_IDS = new Set([
  'efield-3d', 'lens-rays-3d', 'gas-piston-3d', 'standing-waves-3d', 'projectile-motion',
  'lorentz-3d', 'orbit-3d', 'gyro-3d', 'force-bil-3d', 'flux-3d',
]);

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function countKeys(value: unknown): number {
  return Object.values(record(value)).filter(Boolean).length;
}

function totalStudied(progress: StudyProgressDocument): number {
  return countKeys(progress.topicsRead)
    + countKeys(progress.mathsTopicsRead)
    + countKeys(progress.csTopicsRead);
}

function completedLabs(progress: StudyProgressDocument): string[] {
  const labs = record(progress.labsCompleted);
  return Object.keys(labs).filter((id) => Boolean(labs[id]));
}

function quizzes(progress: StudyProgressDocument): Array<{ score: number; total: number }> {
  const old = Array.isArray(progress.quizHistory) ? progress.quizHistory : [];
  const computer = Array.isArray(progress.csQuizHistory) ? progress.csQuizHistory : [];
  return [...old, ...computer].flatMap((value) => {
    const item = record(value);
    const score = Number(item.score);
    const total = Number(item.total);
    return Number.isFinite(score) && Number.isFinite(total) && total > 0 ? [{ score, total }] : [];
  });
}

function bestStreak(progress: StudyProgressDocument): number {
  return Math.max(0, Number(record(progress.streak).best) || 0);
}

function eventCount(progress: StudyProgressDocument, key: string): number {
  return Math.max(0, Number(record(progress.events)[key]) || 0);
}

function flashcardReviews(progress: StudyProgressDocument): number {
  return Object.values(record(progress.flashcards)).reduce<number>((total, value) => {
    return total + Math.max(0, Number(record(value).reps) || 0);
  }, 0);
}

function predictionCount(progress: StudyProgressDocument): number {
  return Object.values(record(progress.predictions)).reduce<number>((total, value) => {
    return total + (Array.isArray(value) ? value.length : 0);
  }, 0);
}

function examHistory(progress: StudyProgressDocument): Array<{ score: number; total: number }> {
  const entries = Array.isArray(progress.examHistory) ? progress.examHistory : [];
  return entries.flatMap((value) => {
    const item = record(value);
    const score = Number(item.score);
    const total = Number(item.total);
    return Number.isFinite(score) && Number.isFinite(total) && total > 0 ? [{ score, total }] : [];
  });
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  { id: 'first-lesson', name: 'First Steps', description: 'Study your first lesson.', category: 'lessons', icon: 'book', isUnlocked: (p) => totalStudied(p) >= 1 },
  { id: 'five-lessons', name: 'Bookworm', description: 'Study five different lessons.', category: 'lessons', icon: 'books', isUnlocked: (p) => totalStudied(p) >= 5 },
  { id: 'twelve-lessons', name: 'Chapter Climber', description: 'Study twelve different lessons.', category: 'lessons', icon: 'graduation', isUnlocked: (p) => totalStudied(p) >= 12 },
  { id: 'first-lab', name: 'Hands On', description: 'Complete your first experiment.', category: 'labs', icon: 'flask', isUnlocked: (p) => completedLabs(p).length >= 1 },
  { id: 'five-labs', name: 'Lab Regular', description: 'Complete five experiments.', category: 'labs', icon: 'flask', isUnlocked: (p) => completedLabs(p).length >= 5 },
  { id: 'ten-labs', name: 'Lab Veteran', description: 'Complete ten experiments.', category: 'labs', icon: 'medal', isUnlocked: (p) => completedLabs(p).length >= 10 },
  { id: 'three-d-explorer', name: '3D Explorer', description: 'Complete two fully 3D Physics experiments.', category: 'labs', icon: 'target', isUnlocked: (p) => completedLabs(p).filter((id) => THREE_D_LAB_IDS.has(id)).length >= 2 },
  { id: 'perfect-quiz', name: 'Flawless', description: 'Score 100% on a quiz.', category: 'quizzes', icon: 'target', isUnlocked: (p) => quizzes(p).some((item) => item.score === item.total) },
  { id: 'quiz-20', name: 'Quiz Grinder', description: 'Answer twenty quiz questions.', category: 'quizzes', icon: 'graduation', isUnlocked: (p) => quizzes(p).reduce((sum, item) => sum + item.total, 0) >= 20 },
  { id: 'streak-3', name: 'Warming Up', description: 'Build a three-day study streak.', category: 'consistency', icon: 'flame', isUnlocked: (p) => bestStreak(p) >= 3 },
  { id: 'streak-7', name: 'On Fire', description: 'Build a seven-day study streak.', category: 'consistency', icon: 'flame', isUnlocked: (p) => bestStreak(p) >= 7 },
  { id: 'first-mastery', name: 'Concept Builder', description: 'Demonstrate mastery of your first topic.', category: 'quizzes', icon: 'medal', isUnlocked: () => false },
  { id: 'three-subjects', name: 'Curious Explorer', description: 'Complete learning activity across three subjects.', category: 'exploration', icon: 'star', isUnlocked: () => false },
  { id: 'streak-14', name: 'Unstoppable', description: 'Build a fourteen-day study streak.', category: 'consistency', icon: 'flame', isUnlocked: (p) => bestStreak(p) >= 14 },
  { id: 'test-ace', name: 'Test Ace', description: 'Score at least 90% on a server-graded test.', category: 'quizzes', icon: 'graduation', isUnlocked: (p) => examHistory(p).some((item) => item.score / item.total >= 0.9) },
  { id: 'exam-5', name: 'Test Ready', description: 'Finish five practice exams.', category: 'quizzes', icon: 'books', isUnlocked: (p) => (Array.isArray(p.examHistory) ? p.examHistory.length : 0) >= 5 },
  { id: 'card-shark', name: 'Card Shark', description: 'Review twenty-five flashcards.', category: 'exploration', icon: 'cards', isUnlocked: (p) => flashcardReviews(p) >= 25 },
  { id: 'predictor', name: 'Hypothesis Tester', description: 'Record five lab predictions.', category: 'labs', icon: 'lightbulb', isUnlocked: (p) => predictionCount(p) >= 5 },
  { id: 'tinkerer', name: 'Playground Tinkerer', description: 'Save a scene in the 3D Playground.', category: 'exploration', icon: 'wrench', isUnlocked: (p) => eventCount(p, 'playground-save') >= 1 },
  { id: 'ai-student', name: 'AI Study Partner', description: 'Ask Teacher five questions.', category: 'exploration', icon: 'sparkles', isUnlocked: (p) => eventCount(p, 'ai-ask') >= 5 },
  { id: 'xp-500', name: 'Rising Star', description: 'Earn 500 XP.', category: 'xp', icon: 'zap', isUnlocked: (p) => (Number(p.xp) || 0) >= 500 },
  { id: 'xp-1500', name: 'Supernova', description: 'Earn 1,500 XP.', category: 'xp', icon: 'star', isUnlocked: (p) => (Number(p.xp) || 0) >= 1500 },
];

export const GAMIFICATION_LEVELS = [
  { xp: 0, name: 'Curious Beginner' },
  { xp: 100, name: 'Lab Rookie' },
  { xp: 250, name: 'Apprentice Physicist' },
  { xp: 500, name: 'Lab Technician' },
  { xp: 850, name: 'Young Scientist' },
  { xp: 1300, name: 'Physics Explorer' },
  { xp: 1900, name: 'Principal Investigator' },
  { xp: 2600, name: 'Physics Legend' },
] as const;
