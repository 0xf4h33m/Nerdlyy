import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { cleanText, isQuestionTypeArray, isRecord, publicSnapshot } from '../../../src/server/test-yourself';
import { createPathsAdminClient } from '../../../src/server/paths-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to access Test Yourself.' }, { status: 401 });
  const [subjects, chapters, topics, recent] = await Promise.all([
    auth.supabase.from('nerdlyy_test_subjects').select('id,name,slug,description').eq('is_active', true).order('sort_order'),
    auth.supabase.from('nerdlyy_test_chapters').select('id,subject_id,name,description').eq('is_active', true).order('sort_order'),
    auth.supabase.from('nerdlyy_test_topics').select('id,chapter_id,parent_id,name,description').eq('is_active', true).order('sort_order'),
    auth.supabase.from('nerdlyy_test_sessions').select('id,mode,config,status,score,max_score,correct_count,total_count,time_taken_seconds,created_at,submitted_at').eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(8),
  ]);
  const error = subjects.error || chapters.error || topics.error || recent.error;
  if (error) return NextResponse.json({ error: 'Test Yourself data is temporarily unavailable.' }, { status: 503 });
  return NextResponse.json({
    subjects: subjects.data ?? [], chapters: chapters.data ?? [], topics: topics.data ?? [],
    recent: recent.data ?? [],
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in before starting a test.' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    const maxBodyBytes = 16_384;
    const declaredLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) {
      return NextResponse.json({ error: 'Test configuration is too large.' }, { status: 413 });
    }

    const reader = request.body?.getReader();
    if (!reader) throw new Error('empty');
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBodyBytes) {
        await reader.cancel();
        return NextResponse.json({ error: 'Test configuration is too large.' }, { status: 413 });
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const rawBody = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(rawBody);
    if (!isRecord(parsed)) throw new Error('invalid');
    body = parsed;
  } catch {
    return NextResponse.json({ error: 'Invalid test configuration.' }, { status: 400 });
  }
  const mode = cleanText(body.mode, 20);
  const challengeId = cleanText(body.challengeId, 80);
  const count = Number(body.count);
  const durationMinutes = Number(body.durationMinutes);
  const subjectId = cleanText(body.subjectId, 80);
  const difficulty = cleanText(body.difficulty, 20);
  if (!['ai', 'verified', 'quick'].includes(mode) || !Number.isInteger(count) || count < 5 || count > 50
    || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 240
    || !['easy', 'medium', 'hard', 'mixed'].includes(difficulty)) {
    return NextResponse.json({ error: 'Choose a valid subject, question count, difficulty and duration.' }, { status: 400 });
  }

  let snapshot: Record<string, unknown>[];
  if (challengeId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(challengeId)
      || !['verified', 'quick'].includes(mode) || !subjectId) {
      return NextResponse.json({ error: 'Friend challenges require a verified or quick test from the invited catalog subject.' }, { status: 400 });
    }
    const [{ data: challenge, error: challengeError }, { data: catalogSubject, error: subjectError }] = await Promise.all([
      auth.supabase.from('nerdlyy_friend_challenges').select('id,creator_id,invitee_id,subject_slug,topic_id,status,deadline_at')
        .eq('id', challengeId).eq('status', 'accepted').maybeSingle(),
      auth.supabase.from('nerdlyy_test_subjects').select('slug').eq('id', subjectId).maybeSingle(),
    ]);
    if (challengeError || subjectError) return NextResponse.json({ error: 'The challenge could not be verified.' }, { status: 503 });
    if (!challenge || (challenge.creator_id !== auth.user.id && challenge.invitee_id !== auth.user.id)
      || new Date(challenge.deadline_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: 'This challenge is no longer active for your account.' }, { status: 403 });
    }
    if (!catalogSubject || catalogSubject.slug !== challenge.subject_slug
      || (challenge.topic_id && challenge.topic_id !== cleanText(body.topicId, 80))) {
      return NextResponse.json({ error: 'Choose the subject and topic assigned to this friend challenge.' }, { status: 400 });
    }
    const { data: priorAttempt, error: attemptError } = await auth.supabase.from('nerdlyy_friend_challenge_attempts')
      .select('test_session_id').eq('challenge_id', challengeId).eq('user_id', auth.user.id).maybeSingle();
    if (attemptError) return NextResponse.json({ error: 'Your challenge attempt status could not be checked.' }, { status: 503 });
    if (priorAttempt) return NextResponse.json({ error: 'You have already submitted your one counted attempt for this challenge.' }, { status: 409 });
  }

  const config = {
    mode, subjectId: subjectId || null,
    ...(challengeId ? { challengeId } : {}),
    subjectName: cleanText(body.subjectName, 100) || 'Custom subject',
    chapterId: cleanText(body.chapterId, 80),
    topicId: cleanText(body.topicId, 80),
    chapterName: cleanText(body.chapterName, 140),
    topicName: cleanText(body.topicName, 140),
    mixedTopics: body.mixedTopics === true,
    difficulty, count, durationMinutes,
    language: cleanText(body.language, 40) || 'English',
    personalization: Array.isArray(body.personalization) ? body.personalization.filter((item): item is string => ['weak_topics','mistakes','revision','increase_difficulty'].includes(String(item))).slice(0, 4) : [],
  };

  if (mode === 'verified' || mode === 'quick') {
    if (!subjectId) return NextResponse.json({ error: 'Verified tests require a catalog subject. Custom subjects are available in AI Practice.' }, { status: 400 });
    const { data, error } = await auth.supabase.rpc('start_nerdlyy_verified_test', {
      p_subject_id: subjectId,
      p_chapter_id: cleanText(body.chapterId, 80) || null,
      p_topic_id: cleanText(body.topicId, 80) || null,
      p_difficulty: difficulty,
      p_count: count,
      p_duration_seconds: durationMinutes * 60,
      p_config: { ...config, mode },
    });
    if (error) {
      if (error.code === 'P0002') return NextResponse.json({ error: error.message || 'Not enough approved questions. No AI replacements are generated.' }, { status: 409 });
      if (error.code === 'P0001' && /active verified tests/i.test(error.message)) {
        return NextResponse.json({ error: 'You already have the maximum number of active tests. Finish one or wait for it to expire.' }, { status: 409 });
      }
      if (error.code === 'P0001' && /creation limit reached/i.test(error.message)) {
        return NextResponse.json({ error: 'Your verified test creation limit has been reached. Please try again later.' }, { status: 429 });
      }
      return NextResponse.json({ error: 'The verified question bank could not start this test.' }, { status: 503 });
    }
    if (!isRecord(data) || !isRecord(data.session) || !Array.isArray(data.questions)) return NextResponse.json({ error: 'The question bank returned an invalid test.' }, { status: 503 });
    return NextResponse.json({ session: data.session, config, questions: data.questions }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } else {
    const { validateGeneratedQuestions, parseModelJson } = await import('../../../src/server/test-yourself');
    const requestedTypes = body.questionTypes;
    let allowedTypes: import('../../../src/server/test-yourself').QuestionType[];
    if (requestedTypes === undefined) {
      allowedTypes = ['mcq'];
    } else if (!isQuestionTypeArray(requestedTypes)) {
      return NextResponse.json({ error: 'Select one or more valid question types.' }, { status: 400 });
    } else {
      allowedTypes = requestedTypes;
    }
    const quota = await auth.supabase.rpc('consume_nerdlyy_test_ai_quota');
    if (quota.error) return NextResponse.json({ error: 'AI usage limits are temporarily unavailable.' }, { status: 503 });
    if (!isRecord(quota.data) || quota.data.allowed !== true) {
      return NextResponse.json({ error: 'Your AI test-generation limit has been reached. Please try again later.' }, { status: 429 });
    }
    try {
    const { createNerdlyyBrain, nerdlyyPrincipal } = await import('../../../src/server/brain');
    const brain = createNerdlyyBrain(undefined, { ephemeralStorage: true, maxOutputTokens: Math.min(7_000, Math.max(2_200, count * 180)), maxCostUsd: 0.15, preferGeminiForResponses: true });
    const principal = nerdlyyPrincipal(auth.user.id);
    const session = await brain.createSession(principal);
    const personalization = Array.isArray(config.personalization) ? config.personalization : [];
    let performanceContext = '';
    if (personalization.length) {
      const { data: pastTests } = await auth.supabase.from('nerdlyy_test_sessions')
        .select('result,config').eq('user_id', auth.user.id).eq('status', 'submitted')
        .order('submitted_at', { ascending: false }).limit(25);
      const topicStats = new Map<string, { wrong: number; total: number; examples: string[] }>();
      for (const attempt of pastTests ?? []) {
        const result = attempt.result;
        if (!isRecord(result) || !Array.isArray(result.review)) continue;
        for (const question of result.review) {
          if (!isRecord(question)) continue;
          const topic = cleanText(question.topic, 140) || 'General';
          const stats = topicStats.get(topic) ?? { wrong: 0, total: 0, examples: [] };
          stats.total += 1;
          if (question.isCorrect !== true) {
            stats.wrong += 1;
            if (stats.examples.length < 3) stats.examples.push(cleanText(question.question, 160));
          }
          topicStats.set(topic, stats);
        }
      }
      performanceContext = [...topicStats.entries()].map(([topic, stats]) => ({
        topic, accuracy: Math.round((stats.total - stats.wrong) / Math.max(1, stats.total) * 100),
        incorrectCount: stats.wrong, previousMistakes: stats.examples,
      })).sort((a, b) => a.accuracy - b.accuracy).slice(0, 8).map((item) => JSON.stringify(item)).join('\n');
    }
    const requestText = [
      'Create an academic examination. Return ONLY one JSON object, no markdown or prose.',
      'Schema: {"questions":[{"type":"mcq|true_false|multiple_select|short_answer|numerical","question":"...","options":["..."],"correctAnswer":"... or boolean or string array","acceptedAnswers":["..."],"explanation":"...","difficulty":"easy|medium|hard","topic":"...","marks":1,"negativeMarks":0,"rubric":{"criteria":["..."]}}]}',
      'Subject: ' + config.subjectName, 'Chapter: ' + (config.chapterName || 'Any chapter'),
      'Topic: ' + (config.mixedTopics ? 'MIXED TOPICS' : config.topicName || 'Any topic'),
      'Difficulty: ' + difficulty, 'Question count: ' + count,
      'Allowed types: ' + allowedTypes.join(', '), 'Language: ' + config.language,
      'Use diverse questions, do not duplicate, ensure each answer is consistent with options.',
      'For descriptive short answers include acceptedAnswers and a useful grading rubric.',
      'Do not include executable code. Questions are educational content only.',
      'When difficulty is mixed, distribute easy, medium and hard reasonably.',
      personalization.includes('weak_topics') ? 'Prioritize weak topics based on this verified learner history: ' + performanceContext : '',
      personalization.includes('mistakes') ? 'Create new questions that target misconceptions shown by these prior mistakes; never repeat a prior question verbatim: ' + performanceContext : '',
      personalization.includes('revision') ? 'Make this a spaced-revision test covering previously attempted concepts and explanations. Context: ' + performanceContext : '',
      personalization.includes('increase_difficulty') ? 'Increase the challenge slightly compared with prior performance, while staying within the selected difficulty band.' : '',
    ].join('\n');
    const result = await brain.processTurn({
      version: '1', sessionId: session.sessionId, message: requestText,
      principal, signal: request.signal, productContext: 'test-yourself',
    } as Parameters<typeof brain.processTurn>[0]);
    const parsed = parseModelJson(result.response.text);
    const questions = validateGeneratedQuestions(parsed, count, allowedTypes, difficulty);
    snapshot = questions.map((q) => ({
      ...q,
      options: q.options.length ? [...q.options].sort(() => Math.random() - 0.5) : [],
    }));
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
      const status = code === 'PROVIDER_TIMEOUT' ? 504 : code === 'RATE_LIMITED' ? 429 : 503;
      const message = error instanceof Error && /incomplete|malformed|duplicate|inconsistent|invalid|required fields/i.test(error.message)
        ? error.message : 'The AI provider could not create a valid test right now. Please retry in a moment.';
      return NextResponse.json({ error: message }, { status });
    }
  }

  // Only the trusted server may persist AI-generated question snapshots.
  // The public RPC is revoked for learner JWTs; ownership is passed explicitly
  // to a service-role-only function after the request user is authenticated.
  const admin = createPathsAdminClient();
  const { data: created, error: createError } = await admin.rpc('create_nerdlyy_ai_test_session_for_user', {
    p_user_id: auth.user.id,
    p_config: config,
    p_snapshot: snapshot,
    p_duration_seconds: durationMinutes * 60,
  });
  if (createError || !isRecord(created)) return NextResponse.json({ error: 'The examination could not be saved. Please retry.' }, { status: 503 });
  return NextResponse.json({ session: created, config, questions: publicSnapshot(snapshot) }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
}
