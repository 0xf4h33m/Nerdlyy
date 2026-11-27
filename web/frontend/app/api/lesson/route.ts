import { NextResponse, type NextRequest } from 'next/server';
import { Value } from 'typebox/value';
import { TeachingTurnRequestSchema } from '@nerdlyy/brain';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../src/server/brain';
import { isSameOriginRequest } from '../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const encoder = new TextEncoder();
function sse(event: string, data: unknown): Uint8Array {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to continue this lesson.' }, { status: 401 });
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > 65_536) return NextResponse.json({ error: 'That lesson message is too large.' }, { status: 413 });
    try { payload = JSON.parse(rawBody) as unknown; }
    catch { return NextResponse.json({ error: 'The lesson request is not valid JSON.' }, { status: 400 }); }
    if (!Value.Check(TeachingTurnRequestSchema, payload)) {
      return NextResponse.json({ error: 'Add a lesson message and choose a valid session.' }, { status: 400 });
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
    const brain = createNerdlyyBrain((event) => {
      if (!request.signal.aborted) {
        try { publisher?.(event.type, event); } catch { /* the browser may close its stream */ }
      }
      return Promise.resolve();
    }, {}, auth);
    const principal = nerdlyyPrincipal(user.id);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        publisher = (name, body) => controller.enqueue(sse(name, body));
        void (async () => {
          try {
            const response = await brain.processTurn({ ...lessonPayload, principal, signal: request.signal } as Parameters<typeof brain.processTurn>[0]);
            try { controller.enqueue(sse('lesson.completed', response)); } catch { /* client disconnected */ }
          } catch (error) {
            console.error('lesson.turn_failed', error);
            try { controller.enqueue(sse('lesson.error', { message: 'Teacher could not finish that lesson turn. Your message may be retried.' })); } catch { /* client disconnected */ }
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
    console.error('lesson.request_failed', error);
    const message = error instanceof Error && /not configured/i.test(error.message)
      ? 'Connect Supabase and a model provider key in the project environment.'
      : 'The lesson service is not ready. Check its Supabase and model provider settings.';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
