import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function hasSafeOrigin(request: NextRequest): boolean {
  return isSameOriginRequest(request);
}

async function authenticatedClient(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, false);
  if (!auth) return null;
  return { supabase: auth.supabase, userId: auth.user.id };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticatedClient(request);
    if (!auth) return json({ error: 'Sign in to sync your Physics and Computer Science progress.' }, 401);

    const { data, error } = await auth.supabase
      .from('nerdlyy_subject_progress')
      .select('progress,updated_at')
      .maybeSingle();

    if (error) throw error;
    return json({
      progress: data?.progress ?? {},
      updatedAt: data?.updated_at ?? null,
      userId: auth.userId,
    });
  } catch (error) {
    console.error('subject_progress.read_failed', error);
    return json({ error: 'Subject progress could not be loaded.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!hasSafeOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);

    const auth = await authenticatedClient(request);
    if (!auth) return json({ error: 'Sign in to sync your learning progress.' }, 401);

    const raw = await request.text();
    if (Buffer.byteLength(raw, 'utf8') > 1_500_000) {
      return json({ error: 'The subject progress document is too large.' }, 413);
    }

    let body: unknown;
    try { body = JSON.parse(raw) as unknown; }
    catch { return json({ error: 'The subject progress document is not valid JSON.' }, 400); }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json({ error: 'A valid subject progress document is required.' }, 400);
    }

    const expectedUserId = (body as Record<string, unknown>).expectedUserId;
    if (typeof expectedUserId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(expectedUserId)) {
      return json({ error: 'The progress sync account identity is invalid. Refresh the page and try again.' }, 400);
    }
    if (expectedUserId !== auth.userId) {
      return json({ error: 'The signed-in account changed. Refresh the page before syncing progress.' }, 409);
    }

    const document = (body as Record<string, unknown>).progress;
    if (!document || typeof document !== 'object' || Array.isArray(document)) {
      return json({ error: 'A valid subject progress document is required.' }, 400);
    }

    const { data, error } = await auth.supabase.rpc('save_nerdlyy_subject_progress', {
      p_progress: document as Record<string, unknown>,
    });
    if (error) throw error;

    return json({
      progress: data ?? document,
      syncedAt: new Date().toISOString(),
      userId: auth.userId,
    });
  } catch (error) {
    console.error('subject_progress.write_failed', error);
    return json({ error: 'Subject progress could not be saved.' }, 503);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!hasSafeOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);

    const auth = await authenticatedClient(request);
    if (!auth) return json({ error: 'Sign in to manage your synced progress.' }, 401);

    const raw = await request.text();
    if (Buffer.byteLength(raw, 'utf8') > 4_096) {
      return json({ error: 'The cloud deletion request is too large.' }, 413);
    }
    let body: unknown;
    try { body = JSON.parse(raw) as unknown; }
    catch { return json({ error: 'The cloud deletion request is not valid JSON.' }, 400); }
    const expectedUserId = body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>).expectedUserId
      : null;
    if (typeof expectedUserId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(expectedUserId)) {
      return json({ error: 'The deletion account identity is invalid. Refresh the page and try again.' }, 400);
    }
    if (expectedUserId !== auth.userId) {
      return json({ error: 'The signed-in account changed. Refresh the page before deleting cloud progress.' }, 409);
    }

    const { error } = await auth.supabase.rpc('delete_nerdlyy_subject_progress');
    if (error) throw error;
    return json({ ok: true, userId: auth.userId });
  } catch (error) {
    console.error('subject_progress.delete_failed', error);
    return json({ error: 'Synced subject progress could not be deleted.' }, 503);
  }
}
