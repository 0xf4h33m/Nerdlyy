import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { cleanText, isQuestionType, isRecord } from '../../../../src/server/test-yourself';
import { readBoundedJson } from '../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return { response: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) };
  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (error || data !== true) return { response: NextResponse.json({ error: 'Administrator access required.' }, { status: 403 }) };
  return { auth };
}

async function GET__impl(request: NextRequest) {
  const checked = await requireAdmin(request);
  if (checked.response) return checked.response;
  const db = checked.auth!.supabase;
  const [subjects, chapters, topics, questions] = await Promise.all([
    db.from('nerdlyy_test_subjects').select('*').order('sort_order'),
    db.from('nerdlyy_test_chapters').select('*').order('sort_order'),
    db.from('nerdlyy_test_topics').select('*').order('sort_order'),
    db.from('nerdlyy_test_questions').select('*').order('created_at', { ascending: false }).limit(200),
  ]);
  const error = subjects.error || chapters.error || topics.error || questions.error;
  if (error) return NextResponse.json({ error: 'Question bank data could not be loaded.' }, { status: 503 });
  return NextResponse.json({ subjects: subjects.data ?? [], chapters: chapters.data ?? [], topics: topics.data ?? [], questions: questions.data ?? [] }, { headers: { 'Cache-Control': 'private, no-store' } });
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('ty_admin.read_failed', error);
    return NextResponse.json({ error: 'The question bank could not be loaded.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}


async function POST__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const checked = await requireAdmin(request);
  if (checked.response) return checked.response;
  const parsed = await readBoundedJson(request, 16_384);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.value;
  if (!isRecord(body)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  const db = checked.auth!.supabase;
  const kind = cleanText(body.kind, 20);

  if (kind === 'subject') {
    const name = cleanText(body.name, 100);
    const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
    if (!name || !slug) return NextResponse.json({ error: 'Enter a valid subject name.' }, { status: 400 });
    const { data, error } = await db.from('nerdlyy_test_subjects').insert({ name, slug, description: cleanText(body.description, 500) }).select().single();
    if (error) return NextResponse.json({ error: 'Subject could not be created. It may already exist.' }, { status: 409 });
    return NextResponse.json({ item: data }, { status: 201 });
  }
  if (kind === 'chapter' || kind === 'topic') {
    const name = cleanText(body.name, 140);
    const parentId = cleanText(body.parentId, 80);
    if (!name || !parentId) return NextResponse.json({ error: 'Select a parent and enter a name.' }, { status: 400 });
    if (kind === 'chapter') {
      const { data, error } = await db.from('nerdlyy_test_chapters').insert({
        subject_id: parentId, name, description: cleanText(body.description, 500),
      }).select().single();
      if (error) return NextResponse.json({ error: 'Chapter could not be created.' }, { status: 400 });
      return NextResponse.json({ item: data }, { status: 201 });
    }
    const topicParentId = cleanText(body.topicParentId, 80);
    if (topicParentId) {
      const { data: parentTopic } = await db.from('nerdlyy_test_topics').select('id').eq('id', topicParentId).eq('chapter_id', parentId).is('parent_id', null).maybeSingle();
      if (!parentTopic) return NextResponse.json({ error: 'Choose a root topic in the selected chapter before adding a subtopic.' }, { status: 400 });
    }
    const { data, error } = await db.from('nerdlyy_test_topics').insert({
      chapter_id: parentId, parent_id: topicParentId || null,
      name, description: cleanText(body.description, 500),
    }).select().single();
    if (error) return NextResponse.json({ error: 'Topic could not be created.' }, { status: 400 });
    return NextResponse.json({ item: data }, { status: 201 });
  }
  if (kind === 'question') {
    const subjectId = cleanText(body.subjectId, 80);
    const questionType = cleanText(body.questionType, 30);
    const prompt = cleanText(body.prompt, 4000);
    const options = Array.isArray(body.options) ? body.options.map((x) => cleanText(x, 500)).filter(Boolean).slice(0, 8) : [];
    const answerText = cleanText(body.correctAnswer, 1000);
    const explanation = cleanText(body.explanation, 1800);
    const difficulty = cleanText(body.difficulty, 20);
    const marks = Number(body.marks ?? 1);
    const negativeMarks = Number(body.negativeMarks ?? 0);
    if (!subjectId || !prompt || !answerText || !explanation || !isQuestionType(questionType)
      || !['easy','medium','hard'].includes(difficulty) || !Number.isFinite(marks) || marks <= 0 || marks > 100
      || !Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) {
      return NextResponse.json({ error: 'Complete all required question fields.' }, { status: 400 });
    }
    const chapterId = cleanText(body.chapterId, 80);
    const topicId = cleanText(body.topicId, 80);
    if (chapterId) {
      const { data: chapter } = await db.from('nerdlyy_test_chapters').select('id').eq('id', chapterId).eq('subject_id', subjectId).maybeSingle();
      if (!chapter) return NextResponse.json({ error: 'The selected chapter does not belong to this subject.' }, { status: 400 });
    }
    if (topicId) {
      const { data: topic } = await db.from('nerdlyy_test_topics').select('id').eq('id', topicId).eq('chapter_id', chapterId).maybeSingle();
      if (!chapterId || !topic) return NextResponse.json({ error: 'The selected topic does not belong to this chapter.' }, { status: 400 });
    }
    let correctAnswer: unknown = answerText;
    if (questionType === 'true_false') {
      if (!['true', 'false'].includes(answerText.toLowerCase())) return NextResponse.json({ error: 'True/False answers must be True or False.' }, { status: 400 });
      correctAnswer = answerText.toLowerCase() === 'true';
    }
    if (questionType === 'multiple_select') correctAnswer = answerText.split('|').map((x) => x.trim()).filter(Boolean);
    if (questionType === 'short_answer' && (!isRecord(body.rubric) || Object.keys(body.rubric).length === 0 || JSON.stringify(body.rubric).length > 5000)) return NextResponse.json({ error: 'Short-answer questions require a grading rubric.' }, { status: 400 });
    if (questionType === 'numerical') {
      const parsed = Number(answerText);
      if (!Number.isFinite(parsed)) return NextResponse.json({ error: 'Numerical answers must be valid numbers.' }, { status: 400 });
      correctAnswer = String(parsed);
    }
    if (questionType === 'mcq' && (options.length < 2 || new Set(options).size !== options.length || !options.includes(String(correctAnswer)))) return NextResponse.json({ error: 'The correct MCQ answer must exactly match one of its options.' }, { status: 400 });
    if (questionType === 'multiple_select' && (options.length < 3 || !Array.isArray(correctAnswer) || !correctAnswer.length || new Set(options).size !== options.length || new Set(correctAnswer).size !== correctAnswer.length || !correctAnswer.every((x) => options.includes(x)))) return NextResponse.json({ error: 'Every correct multiple-select answer must match an option.' }, { status: 400 });
    const { data: duplicate } = await db.from('nerdlyy_test_questions').select('id').eq('subject_id', subjectId).eq('prompt', prompt).maybeSingle();
    if (duplicate) return NextResponse.json({ error: 'A question with this exact wording already exists in this subject.' }, { status: 409 });
    const { data, error } = await db.from('nerdlyy_test_questions').insert({
      subject_id: subjectId, chapter_id: chapterId || null,
      topic_id: topicId || null, question_type: questionType,
      prompt, options, correct_answer: correctAnswer,
      accepted_answers: Array.isArray(body.acceptedAnswers) ? body.acceptedAnswers.filter((item): item is string => typeof item === 'string').map((item) => cleanText(item, 500)).filter(Boolean).slice(0, 12) : [],
      explanation, difficulty, marks, negative_marks: negativeMarks,
      rubric: isRecord(body.rubric) ? body.rubric : {}, status: 'pending',
      created_by: checked.auth!.user.id,
    }).select().single();
    if (error) return NextResponse.json({ error: 'Question could not be saved.' }, { status: 400 });
    return NextResponse.json({ item: data }, { status: 201 });
  }
  return NextResponse.json({ error: 'Unknown admin action.' }, { status: 400 });
}
export async function POST(request: NextRequest) {
  try {
    return await POST__impl(request);
  } catch (error) {
    console.error('ty_admin.create_failed', error);
    return NextResponse.json({ error: 'The question could not be created.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}


async function PATCH__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const checked = await requireAdmin(request);
  if (checked.response) return checked.response;
  const parsed = await readBoundedJson(request, 16_384);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.value;
  if (!isRecord(body)) return NextResponse.json({ error: 'Invalid admin action.' }, { status: 400 });
  const db = checked.auth!.supabase;
  if (body.kind === 'catalog') {
    const table = body.catalogType === 'subject' ? 'nerdlyy_test_subjects'
      : body.catalogType === 'chapter' ? 'nerdlyy_test_chapters'
        : body.catalogType === 'topic' ? 'nerdlyy_test_topics' : null;
    if (!table || !cleanText(body.id, 80) || typeof body.isActive !== 'boolean') return NextResponse.json({ error: 'Invalid catalog update.' }, { status: 400 });
    const update: Record<string, unknown> = { is_active: body.isActive };
    const name = cleanText(body.name, 140);
    if (name) {
      update.name = name;
      if (body.catalogType === 'subject') update.slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
    }
    const { error } = await db.from(table).update(update).eq('id', body.id);
    if (error) return NextResponse.json({ error: 'Catalog item could not be updated.' }, { status: 400 });
    return NextResponse.json({ updated: true });
  }
  if (body.action === 'edit') {
    const questionType = cleanText(body.questionType, 30);
    const prompt = cleanText(body.prompt, 4000);
    const options = Array.isArray(body.options) ? body.options.map((x) => cleanText(x, 500)).filter(Boolean).slice(0, 8) : [];
    const answerText = cleanText(body.correctAnswer, 1000);
    const explanation = cleanText(body.explanation, 1800);
    const difficulty = cleanText(body.difficulty, 20);
    const marks = Number(body.marks ?? 1);
    const negativeMarks = Number(body.negativeMarks ?? 0);
    const subjectId = cleanText(body.subjectId, 80);
    if (!cleanText(body.id, 80) || !subjectId || !prompt || !answerText || !explanation || !isQuestionType(questionType)
      || !['easy','medium','hard'].includes(difficulty) || !Number.isFinite(marks) || marks <= 0 || marks > 100
      || !Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) {
      return NextResponse.json({ error: 'Complete all required question fields.' }, { status: 400 });
    }
    const chapterId = cleanText(body.chapterId, 80);
    const topicId = cleanText(body.topicId, 80);
    if (chapterId) {
      const { data: chapter } = await db.from('nerdlyy_test_chapters').select('id').eq('id', chapterId).eq('subject_id', subjectId).maybeSingle();
      if (!chapter) return NextResponse.json({ error: 'The selected chapter does not belong to this subject.' }, { status: 400 });
    }
    if (topicId) {
      const { data: topic } = await db.from('nerdlyy_test_topics').select('id').eq('id', topicId).eq('chapter_id', chapterId).maybeSingle();
      if (!chapterId || !topic) return NextResponse.json({ error: 'The selected topic does not belong to this chapter.' }, { status: 400 });
    }
    let correctAnswer: unknown = answerText;
    if (questionType === 'true_false') {
      if (!['true','false'].includes(answerText.toLowerCase())) return NextResponse.json({ error: 'Choose True or False.' }, { status: 400 });
      correctAnswer = answerText.toLowerCase() === 'true';
    }
    if (questionType === 'multiple_select') correctAnswer = answerText.split('|').map((x) => x.trim()).filter(Boolean);
    if (questionType === 'short_answer' && (!isRecord(body.rubric) || Object.keys(body.rubric).length === 0 || JSON.stringify(body.rubric).length > 5000)) return NextResponse.json({ error: 'Short-answer questions require a grading rubric.' }, { status: 400 });
    if (questionType === 'numerical') {
      const parsed = Number(answerText);
      if (!Number.isFinite(parsed)) return NextResponse.json({ error: 'Numerical answers must be valid numbers.' }, { status: 400 });
      correctAnswer = String(parsed);
    }
    if (questionType === 'mcq' && (options.length < 2 || new Set(options).size !== options.length || !options.includes(answerText))) return NextResponse.json({ error: 'Correct answer must match one option.' }, { status: 400 });
    if (questionType === 'multiple_select' && (options.length < 3 || !Array.isArray(correctAnswer) || !correctAnswer.length || new Set(options).size !== options.length || new Set(correctAnswer).size !== correctAnswer.length || !correctAnswer.every((x) => options.includes(x)))) return NextResponse.json({ error: 'Every correct answer must match an option.' }, { status: 400 });
    const { data: duplicate } = await db.from('nerdlyy_test_questions').select('id')
      .eq('subject_id', subjectId).eq('prompt', prompt).neq('id', body.id).maybeSingle();
    if (duplicate) return NextResponse.json({ error: 'A question with this exact wording already exists in this subject.' }, { status: 409 });
    const { data, error } = await db.from('nerdlyy_test_questions').update({
      subject_id: subjectId, question_type: questionType, prompt, options, correct_answer: correctAnswer,
      chapter_id: cleanText(body.chapterId, 80) || null, topic_id: cleanText(body.topicId, 80) || null,
      accepted_answers: Array.isArray(body.acceptedAnswers) ? body.acceptedAnswers.filter((item): item is string => typeof item === 'string').map((item) => cleanText(item, 500)).filter(Boolean).slice(0, 12) : [],
      explanation, difficulty, marks, negative_marks: negativeMarks,
      rubric: isRecord(body.rubric) ? body.rubric : {}, status: 'pending',
      reviewed_by: null, reviewed_at: null, updated_at: new Date().toISOString(),
    }).eq('id', body.id).select().single();
    if (error) return NextResponse.json({ error: 'Question could not be updated.' }, { status: 400 });
    return NextResponse.json({ item: data });
  }
  if (!cleanText(body.id, 80) || !['approved','rejected','archived','pending'].includes(cleanText(body.status, 20))) {
    return NextResponse.json({ error: 'Invalid question review action.' }, { status: 400 });
  }
  const { data, error } = await db.from('nerdlyy_test_questions').update({
    status: body.status, reviewed_by: checked.auth!.user.id, reviewed_at: new Date().toISOString(),
  }).eq('id', body.id).select('id,status').single();
  if (error) return NextResponse.json({ error: 'Question status could not be updated.' }, { status: 400 });
  return NextResponse.json({ item: data });
}
export async function PATCH(request: NextRequest) {
  try {
    return await PATCH__impl(request);
  } catch (error) {
    console.error('ty_admin.update_failed', error);
    return NextResponse.json({ error: 'The question could not be updated.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}


async function DELETE__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const checked = await requireAdmin(request);
  if (checked.response) return checked.response;
  const parsed = await readBoundedJson(request, 16_384);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.value;
  if (!isRecord(body) || !cleanText(body.id, 80)) return NextResponse.json({ error: 'Select a question to remove.' }, { status: 400 });
  const { error } = await checked.auth!.supabase.from('nerdlyy_test_questions').delete().eq('id', body.id);
  if (error) return NextResponse.json({ error: 'Question could not be removed.' }, { status: 400 });
  return NextResponse.json({ removed: true });
}
export async function DELETE(request: NextRequest) {
  try {
    return await DELETE__impl(request);
  } catch (error) {
    console.error('ty_admin.delete_failed', error);
    return NextResponse.json({ error: 'The question could not be removed.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
