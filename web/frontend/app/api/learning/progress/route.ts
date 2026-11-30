import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';
import { createPathsAdminClient } from '../../../../src/server/paths-admin';
import { PYTHON_TOPICS } from '../../../../src/features/python/curriculumData';
import { PRACTICE_CHALLENGES } from '../../../../src/features/labs/challengeCatalog';
import { isSameOriginRequest } from '../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to sync learning progress.' }, 401);

    const { data, error } = await supabase
      .from('nerdlyy_learning_progress')
      .select('feature,item_id,status,attempts,best_score,completed_at,updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    return response({ progress: data ?? [] });
  } catch (error) {
    console.error('learning_progress.read_failed', error);
    return response({ error: 'Learning progress could not be loaded.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return response({ error: 'Cross-origin requests are not allowed.' }, 403);

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response({ error: 'Sign in to sync learning progress.' }, 401);

    const maxBodyBytes = 4_096;
    const declaredLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) {
      return response({ error: 'The progress update is too large.' }, 413);
    }

    let rawBody = '';
    try {
      const reader = request.body?.getReader();
      if (!reader) return response({ error: 'The progress update is empty.' }, 400);
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxBodyBytes) {
          await reader.cancel();
          return response({ error: 'The progress update is too large.' }, 413);
        }
        chunks.push(value);
      }
      const bytes = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      rawBody = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return response({ error: 'The progress update is not valid UTF-8.' }, 400);
    }

    let body: unknown;
    try { body = JSON.parse(rawBody) as unknown; }
    catch { return response({ error: 'The progress update is not valid JSON.' }, 400); }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return response({ error: 'Enter a valid progress update.' }, 400);
    }

    const value = body as Record<string, unknown>;
    const feature = value.feature;
    const itemId = typeof value.itemId === 'string' ? value.itemId : '';
    const status = value.status;
    const score = typeof value.score === 'number' ? value.score : 0;

    if (
      (feature !== 'python_track' && feature !== 'practice_labs')
      || !/^[a-z0-9-]{1,100}$/u.test(itemId)
      || (status !== 'started' && status !== 'completed')
      || !Number.isInteger(score) || score < 0 || score > 100
      || (status === 'started' && score !== 0)
      || (status === 'completed' && score !== 100)
    ) {
      return response({ error: 'Check the progress details and try again.' }, 400);
    }

    if (feature === 'python_track') {
      const topic = PYTHON_TOPICS.find((item) => item.id === itemId);
      if (!topic) return response({ error: 'That lesson does not exist.' }, 404);

      if (status === 'completed') {
        const answerIndex = value.answerIndex;
        const question = topic.check[0];
        if (!Number.isInteger(answerIndex) || answerIndex !== question?.answer) {
          return response({ error: 'Complete the concept check before marking this lesson done.' }, 400);
        }
      }
    } else {
      const challengeExists = PRACTICE_CHALLENGES.some((item) => item.id === itemId);
      if (!challengeExists) return response({ error: 'That practice challenge does not exist.' }, 404);
      // Practice Labs executes in the browser. Its completion remains learner-reported,
      // informational progress and must never be treated as verified assessment evidence.
    }

    // The authenticated user is resolved above. Only this server-side service-role
    // call can write progress; learner JWTs cannot invoke the underlying RPC directly.
    const admin = createPathsAdminClient();
    const { data, error } = await admin.rpc('record_nerdlyy_progress_for_user', {
      p_user_id: user.id,
      p_feature: feature,
      p_item_id: itemId,
      p_status: status,
      p_score: score,
    });
    if (error) throw error;

    return response({ progress: data });
  } catch (error) {
    console.error('learning_progress.write_failed', error);
    return response({ error: 'Learning progress could not be saved.' }, 503);
  }
}
