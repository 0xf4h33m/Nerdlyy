import { NextResponse, type NextRequest } from 'next/server';
import { readBoundedJson } from '../../../src/server/request-body';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { findCurriculumAnswer } from '../../../src/server/curriculum-answer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Answers a learner's question from the curriculum that ships with the site.
 * Used by the classroom when the AI provider fails, degrades or returns
 * nothing, so a failed AI turn still teaches something real.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  }

  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  if (!parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) {
    return NextResponse.json({ error: 'The curriculum answer request must be a JSON object.' }, { status: 400 });
  }

  const body = parsed.value as { question?: unknown };
  const question = typeof body.question === 'string' ? body.question : '';
  if (!question.trim()) {
    return NextResponse.json({ error: 'Send a question to look up.' }, { status: 400 });
  }

  try {
    const match = findCurriculumAnswer(question);
    if (!match) return NextResponse.json({ found: false });

    return NextResponse.json(
      {
        found: true,
        subject: match.subject,
        title: match.title,
        module: match.module,
        answer: match.answer,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    // The fallback must never itself become an error surface.
    return NextResponse.json({ found: false });
  }
}
