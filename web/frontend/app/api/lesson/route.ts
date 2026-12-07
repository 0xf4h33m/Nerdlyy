import { NextResponse, type NextRequest } from 'next/server';
import { Value } from 'typebox/value';
import { asBrainError, TeachingTurnRequestSchema } from '@nerdlyy/brain';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../src/server/brain';
import { createPathsAdminClient } from '../../../src/server/paths-admin';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { PUBLIC_LESSON_RETRY_MESSAGE, reportServerError } from '../../../src/server/error-reporting';
import { readBoundedJson } from '../../../src/server/request-body';
import { getClassroomSyllabusSystemPrompt } from '../../../src/server/classroom-syllabus-context';
import { getNerdlyyKnowledgeContext } from '../../../src/server/nerdlyy-knowledge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const encoder = new TextEncoder();

function publicLessonError(error: unknown): { code: string; message: string } {
  const normalized = asBrainError(error);
  switch (normalized.code) {
    case 'RATE_LIMITED':
      return { code: normalized.code, message: 'The AI provider is temporarily busy. Please wait a moment and try again.' };
    case 'PROVIDER_TIMEOUT':
      return { code: normalized.code, message: 'Teacher’s response took too long. Your lesson is safe; please try your question again.' };
    case 'PROVIDER_UNAVAILABLE':
    case 'PROVIDER_AUTH_FAILED':
    case 'PROVIDER_MODEL_NOT_FOUND':
      return { code: normalized.code, message: 'The classroom AI provider is temporarily unavailable. Please try again shortly.' };
    case 'BUDGET_EXCEEDED':
      return { code: normalized.code, message: 'That lesson request is too large to process at once. Try asking a shorter or more focused question.' };
    case 'PERSISTENCE_UNAVAILABLE':
    case 'MEMORY_UNAVAILABLE':
      return { code: normalized.code, message: 'Your lesson could not be saved right now. Please retry in a moment.' };
    default:
      return { code: normalized.code, message: PUBLIC_LESSON_RETRY_MESSAGE };
  }
}

function sse(event: string, data: unknown): Uint8Array {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  let requestId = crypto.randomUUID();
  let turnId: string | undefined;
  let sessionId: string | undefined;
  try {
    if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to continue this lesson.' }, { status: 401 });
    const parsedBody = await readBoundedJson(request, 65_536);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.status === 413 ? 'That lesson message is too large.' : 'The lesson request is not valid JSON.' }, { status: parsedBody.status });
    payload = parsedBody.value;
    if (!Value.Check(TeachingTurnRequestSchema, payload)) {
      return NextResponse.json({ error: 'Add a lesson message and choose a valid session.' }, { status: 400 });
    }
    const requestMeta = payload as { requestId?: unknown; turnId?: unknown; sessionId?: unknown };
    if (typeof requestMeta.requestId === 'string' && /^[A-Za-z0-9._:-]{1,128}$/u.test(requestMeta.requestId)) {
      // Use the same opaque correlation ID in Brain events and production logs.
      requestId = requestMeta.requestId;
      turnId = typeof requestMeta.turnId === 'string' ? requestMeta.turnId : undefined;
      sessionId = typeof requestMeta.sessionId === 'string' ? requestMeta.sessionId : undefined;
    }

    // Every server-side Brain entry point consumes the same account quota;
    // otherwise the SSE lesson route would bypass /api/ai-teacher limits.
    const { data: quotaData, error: quotaError } = await auth.rpc('consume_nerdlyy_ai_quota');
    if (quotaError) throw quotaError;
    const quota = quotaData && typeof quotaData === 'object'
      ? quotaData as Record<string, unknown>
      : null;
    if (!quota || quota.allowed !== true) {
      const retryAfter = Math.min(86_400, Math.max(1, Number(quota?.retryAfterSeconds) || 60));
      const reason = quota?.reason === 'day' ? 'daily'
        : quota?.reason === 'hour' ? 'hourly' : 'per-minute';
      return NextResponse.json({
        ok: false,
        quota: true,
        reason,
        retryAfterSeconds: retryAfter,
        used: Number(quota?.dayUsed) || 0,
        limit: Number(quota?.dayLimit) || 80,
        error: 'Your server-side AI ' + reason + ' limit has been reached. Please try again after the reset.',
      }, {
        status: 429,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfter) },
      });
    }

    const { data: learnerProfile, error: profileError } = await auth.from('nerdlyy_profiles')
      .select('preferred_language').eq('user_id', user.id).maybeSingle();
    if (profileError) throw profileError;
    const lessonPayload = {
      ...(payload as Record<string, unknown>),
      ...(learnerProfile?.preferred_language ? { locale: learnerProfile.preferred_language } : {}),
    };
    let publisher: ((name: string, body: unknown) => void) | undefined;
    // Classroom teaching responses prefer stable Gemini; Groq Qwen is the
    // independent fallback if Gemini is unavailable or returns invalid output.
    const brain = createNerdlyyBrain((event) => {
      if (!request.signal.aborted) {
        try { publisher?.(event.type, event); } catch { /* the browser may close its stream */ }
      }
      return Promise.resolve();
    }, {
      preferGeminiForResponses: true,
      // Give stable Gemini a bounded primary attempt and preserve enough of
      // the stage deadline for the independent Groq Qwen fallback.
      geminiModel: process.env.GEMINI_CLASSROOM_MODEL?.trim() || process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
      // A turn can run analysis and response sequentially under the 55s Brain
      // deadline. Bound each provider attempt so both stages retain fallback time.
      // Leave enough room for the stable Gemini primary and the independent
      // Qwen fallback. The previous 8s attempt budget could expire both routes
      // before a normal long-form classroom answer finished generating.
      modelTimeoutMs: 30_000,
      providerAttemptTimeoutMs: 10_000,
      maxOutputTokens: 1_800,
    }, auth);
    const principal = nerdlyyPrincipal(user.id);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        publisher = (name, body) => controller.enqueue(sse(name, body));
        void (async () => {
          try {
            const trustedLessonPayload = { ...lessonPayload } as Record<string, unknown>;
            // Scope, curriculum guidance and product routing are host-owned; never accept
            // project/product memory routing or system instructions from a lesson body.
            delete trustedLessonPayload.memoryScope;
            delete trustedLessonPayload.productContext;
            delete trustedLessonPayload.systemPrompt;
            const learnerMessage = String(trustedLessonPayload.message ?? '');
            const recentContent = Array.isArray(trustedLessonPayload.content)
              ? trustedLessonPayload.content
                .filter((part): part is { type: string; text: string } => Boolean(part)
                  && typeof part === 'object'
                  && (part as Record<string, unknown>).type === 'text'
                  && typeof (part as Record<string, unknown>).text === 'string')
                .map((part) => part.text)
                .join('\n')
                .slice(-3_000)
              : '';
            const firstPartyKnowledge = getNerdlyyKnowledgeContext({
              message: learnerMessage,
              conversationContext: recentContent,
              referer: request.headers.get('referer') ?? '',
              maxChars: 7_600,
              subjectHint: learnerMessage,
            });
            trustedLessonPayload.systemPrompt = [
              getClassroomSyllabusSystemPrompt(learnerMessage),
              firstPartyKnowledge,
            ].join('\n\n');
            const response = await brain.processTurn({ ...trustedLessonPayload, principal, signal: request.signal, productContext: 'teaching' } as unknown as Parameters<typeof brain.processTurn>[0]);
            const fallbackReasons = response.decisionTrace?.reasonCodes ?? [];
            if (response.decisionTrace?.selectedAction === 'safe-fallback' || response.completion?.state === 'interrupted') {
              console.warn('[Nerdlyy] lesson.safe_fallback', {
                requestId,
                turnId: turnId ?? null,
                sessionId: sessionId ?? null,
                selectedAction: response.decisionTrace?.selectedAction ?? null,
                completionState: response.completion?.state ?? null,
                reasonCodes: fallbackReasons.slice(0, 8),
              });
            }
            try {
              const admin = createPathsAdminClient();
              const activity = await admin.rpc('record_nerdlyy_learning_event', {
                p_user_id: user.id, p_event_type: 'classroom_study', p_subject_slug: null,
                p_chapter_id: null, p_topic_id: null, p_source_feature: 'classroom',
                p_idempotency_key: 'classroom-study:' + requestId,
                p_metadata: { source: 'teacher-turn', mode: 'study-interaction' },
              });
              if (activity.error) throw activity.error;
            } catch (activityError) {
              // Teaching must remain available if the optional activity ledger is not migrated yet.
              console.warn('learning.classroom_activity_not_recorded', activityError instanceof Error ? activityError.message : 'unknown');
            }
            try { controller.enqueue(sse('lesson.completed', response)); } catch { /* client disconnected */ }
          } catch (error) {
            if (!request.signal.aborted) {
              reportServerError('lesson.turn_failed', error, { requestId, turnId, sessionId, stage: 'brain.processTurn' });
              const safeError = publicLessonError(error);
              try { controller.enqueue(sse('lesson.error', { ...safeError, requestId })); } catch { /* client disconnected */ }
            }
          } finally {
            try { controller.close(); } catch { /* client disconnected */ }
          }
        })();
      },
      cancel() { /* request.signal cancels the Brain/model request */ },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'private, no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    reportServerError('lesson.request_failed', error, { requestId, turnId, sessionId, stage: 'http.setup' });
    const safeError = publicLessonError(error);
    return NextResponse.json({
      ok: false,
      ...safeError,
      requestId,
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
