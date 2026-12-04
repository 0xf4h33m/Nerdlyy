import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { createPathsAdminClient } from '../../../../src/server/paths-admin';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';
import { PHYSICS_LESSONS, PHYSICS_TOPICS } from '../../../../src/features/physics/physicsData';
import { MATHS_LESSONS, MATHS_TOPICS } from '../../../../src/features/maths/mathsData';
import { COMPUTER_TOPICS } from '../../../../src/features/computer/computerData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Subject = 'physics' | 'mathematics' | 'computer-science';
type Check = { answer: number };

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function checksFor(subject: Subject, topicId: string): Check[] | null {
  if (subject === 'physics') {
    if (!PHYSICS_TOPICS[topicId]) return null;
    return (PHYSICS_LESSONS[topicId]?.checks ?? []) as Check[];
  }
  if (subject === 'mathematics') {
    if (!MATHS_TOPICS[topicId]) return null;
    return (MATHS_LESSONS[topicId]?.checks ?? []) as Check[];
  }
  const topic = COMPUTER_TOPICS[topicId];
  return topic ? (topic.check ?? []) as Check[] : null;
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const auth = await getRequestSupabase(request);
    if (!auth) return reply({ error: 'Sign in to save verified lesson completion.' }, 401);

    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'The completion request is too large.' : 'Invalid completion request.' }, parsed.status);
    if (!isRecord(parsed.value)) return reply({ error: 'Invalid completion request.' }, 400);

    const subject = parsed.value.subject;
    const topicId = typeof parsed.value.topicId === 'string' ? parsed.value.topicId : '';
    const answers = parsed.value.answers;
    const timezone = typeof parsed.value.timezone === 'string' ? parsed.value.timezone : '';
    if (!['physics', 'mathematics', 'computer-science'].includes(String(subject))
      || !/^[a-z0-9][a-z0-9_-]{0,100}$/u.test(topicId) || !isRecord(answers)) {
      return reply({ error: 'Choose a valid curriculum lesson and submit its knowledge check.' }, 400);
    }

    const typedSubject = subject as Subject;
    const checks = checksFor(typedSubject, topicId);
    if (checks === null) return reply({ error: 'That curriculum topic does not exist.' }, 404);
    if (checks.length === 0) {
      return reply({ error: 'This lesson has no server-verifiable knowledge check yet. Use a verified Test Yourself assessment instead.' }, 409);
    }
    if (Object.keys(answers).length !== checks.length) return reply({ error: 'Answer every knowledge-check question before completing this lesson.' }, 400);

    let score = 0;
    for (let index = 0; index < checks.length; index += 1) {
      const answer = answers[String(index)];
      if (!Number.isInteger(answer) || Number(answer) < 0 || Number(answer) >= 8) {
        return reply({ error: 'One or more answers are invalid.' }, 400);
      }
      if (answer === checks[index]?.answer) score += 1;
    }
    if (score !== checks.length) {
      return reply({ error: 'Answer all knowledge-check questions correctly to record lesson completion.', score, total: checks.length }, 422);
    }

    if (timezone) {
      const timezoneResult = await auth.supabase.rpc('set_nerdlyy_learning_timezone', { p_timezone: timezone });
      if (timezoneResult.error) return reply({ error: 'Your learning timezone is invalid. Check your device settings.' }, 400);
    }

    const sourceFeature = typedSubject === 'physics' ? 'physics_curriculum'
      : typedSubject === 'mathematics' ? 'maths_curriculum' : 'computer_curriculum';
    const admin = createPathsAdminClient();
    const { data, error } = await admin.rpc('record_nerdlyy_learning_event', {
      p_user_id: auth.user.id,
      p_event_type: 'lesson_completed',
      p_subject_slug: typedSubject,
      p_chapter_id: null,
      p_topic_id: topicId,
      p_source_feature: sourceFeature,
      p_idempotency_key: 'lesson-complete:' + typedSubject + ':' + topicId,
      p_metadata: { assessment: 'curriculum-knowledge-check', score, total: checks.length },
    });
    if (error) throw error;

    return reply({ completed: true, duplicate: isRecord(data) && data.inserted === false, score, total: checks.length });
  } catch (error) {
    console.error('learning.lesson_completion_failed', error);
    return reply({ error: 'Verified lesson completion could not be saved.' }, 503);
  }
}
