import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Prefer Google's current stable low-latency Live model; retain the older preview only as a fallback.
const LIVE_MODELS = ['gemini-3.8-live', 'gemini-3.1-flash-live-preview'] as const;

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  }

  try {
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to start a live voice lesson.' }, { status: 401 });

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return NextResponse.json({ error: 'Live voice is not configured yet. You can still use the classroom text chat.' }, { status: 503 });

    const { data: quotaData, error: quotaError } = await auth.rpc('consume_nerdlyy_ai_quota');
    if (quotaError) throw quotaError;
    const quota = quotaData && typeof quotaData === 'object' ? quotaData as Record<string, unknown> : null;
    if (!quota || quota.allowed !== true) {
      const retryAfter = Math.min(86_400, Math.max(1, Number(quota?.retryAfterSeconds) || 60));
      return NextResponse.json({ error: 'Your AI usage limit has been reached. Please try again after the reset.', retryAfterSeconds: retryAfter }, {
        status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfter) },
      });
    }

    let token: string | null = null;
    let selectedModel: string | null = null;
    for (const model of LIVE_MODELS) {
      try {
        const now = Date.now();
        const response = await fetch('https://generativelanguage.googleapis.com/v1alpha/auth_tokens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            uses: 1,
            expireTime: new Date(now + 30 * 60_000).toISOString(),
            newSessionExpireTime: new Date(now + 60_000).toISOString(),
            // The REST AuthToken resource accepts bidiGenerateContentSetup
            // directly (the SDK maps liveConnectConstraints into this shape).
            // Lock only the model and audio modality; the browser supplies its
            // system instruction, voice, transcription and VAD setup.
            bidiGenerateContentSetup: {
              model: `models/${model}`,
              generationConfig: { responseModalities: ['AUDIO'] },
            },
            fieldMask: 'model,generationConfig.responseModalities',
          }),
          cache: 'no-store',
          signal: AbortSignal.timeout(12_000),
        });
        const body = await response.json().catch(() => ({})) as { name?: string; error?: { message?: string } };
        if (response.ok && typeof body.name === 'string' && body.name.startsWith('auth_tokens/')) {
          token = body.name;
          selectedModel = model;
          break;
        }
        console.error('[voice.live-token] Gemini model provisioning failed', {
          model, status: response.status, message: body.error?.message?.slice(0, 180),
        });
      } catch (modelError) {
        console.error('[voice.live-token] Gemini model provisioning request failed', {
          model, error: modelError instanceof Error ? modelError.name : 'unknown',
        });
      }
    }

    if (!token || !selectedModel) {
      return NextResponse.json({ error: 'Live voice could not connect right now. Please try again.' }, { status: 503 });
    }

    return NextResponse.json({ token, model: selectedModel }, {
      headers: { 'Cache-Control': 'no-store, private', Pragma: 'no-cache' },
    });
  } catch (error) {
    console.error('[voice.live-token] Request failed', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Live voice could not start. Please check your connection and try again.' }, { status: 503 });
  }
}
