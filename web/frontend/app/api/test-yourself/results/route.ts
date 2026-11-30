import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isRecord } from '../../../../src/server/test-yourself';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to view your results.' }, { status: 401 });
  const { data, error } = await auth.supabase.from('nerdlyy_test_sessions').select('id,mode,config,status,score,max_score,correct_count,total_count,time_taken_seconds,created_at,submitted_at,result')
    .eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Results could not be loaded.' }, { status: 503 });
  const sessions = data ?? [];
  const completed = sessions.filter((item) => item.status === 'submitted');
  const total = completed.length;
  const average = total ? completed.reduce((sum, item) => sum + (Number(item.score) / Math.max(1, Number(item.max_score))) * 100, 0) / total : 0;
  const highest = total ? Math.max(...completed.map((item) => Number(item.score) / Math.max(1, Number(item.max_score)) * 100)) : 0;
  const accuracyTotal = completed.reduce((sum, item) => sum + (Number(item.correct_count) / Math.max(1, Number(item.total_count))) * 100, 0);
  const subjectMap = new Map<string, { attempted: number; score: number; max: number }>();
  const topicMap = new Map<string, { attempted: number; correct: number }>();
  for (const item of completed) {
    const config = isRecord(item.config) ? item.config : {};
    const subject = typeof config.subjectName === 'string' ? config.subjectName : 'Other';
    const row = subjectMap.get(subject) ?? { attempted: 0, score: 0, max: 0 };
    row.attempted += 1; row.score += Number(item.score); row.max += Number(item.max_score);
    subjectMap.set(subject, row);
    const review = item.result && typeof item.result === 'object' && Array.isArray((item.result as Record<string, unknown>).review)
      ? (item.result as { review: Record<string, unknown>[] }).review : [];
    for (const question of review) {
      const topic = typeof question.topic === 'string' && question.topic.trim() ? question.topic : 'General';
      const topicRow = topicMap.get(topic) ?? { attempted: 0, correct: 0 };
      topicRow.attempted += 1; if (question.isCorrect === true) topicRow.correct += 1;
      topicMap.set(topic, topicRow);
    }
  }
  return NextResponse.json({
    sessions,
    analytics: {
      attempted: sessions.length, completed: total, averageScore: Math.round(average * 10) / 10,
      highestScore: Math.round(highest * 10) / 10,
      accuracy: total ? Math.round(accuracyTotal / total * 10) / 10 : 0,
      subjectPerformance: [...subjectMap.entries()].map(([subject, value]) => ({
        subject, attempted: value.attempted, score: Math.round(value.score / Math.max(1, value.max) * 1000) / 10,
      })),
      topicPerformance: [...topicMap.entries()].map(([topic, value]) => ({
        topic, attempted: value.attempted, accuracy: Math.round(value.correct / Math.max(1, value.attempted) * 1000) / 10,
      })).sort((a, b) => a.accuracy - b.accuracy),
      scoreProgression: completed.slice(0, 12).toReversed().map((item) => ({
        date: item.submitted_at ?? item.created_at,
        score: Math.round(Number(item.score) / Math.max(1, Number(item.max_score)) * 1000) / 10,
        subject: isRecord(item.config) && typeof item.config.subjectName === 'string' ? item.config.subjectName : 'Practice',
      })),
    },
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}
