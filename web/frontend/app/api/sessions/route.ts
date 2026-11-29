import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../src/server/brain';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { reportServerError } from '../../../src/server/error-reporting';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to open your lessons.' }, { status: 401 });
    const db = auth;
    const { data, error: queryError } = await db.from('nerdlyy_sessions')
      .select('session_id,status,created_at,updated_at')
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id)
      .order('updated_at', { ascending: false }).limit(25);
    if (queryError) throw queryError;
    const providerReady = Boolean(
      process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
      || (process.env.MODEL_PROVIDER && process.env.MODEL_API_KEY),
    );
    return NextResponse.json({ sessions: data ?? [], lessonReady: providerReady }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    reportServerError('sessions.list_failed', error, { requestId: crypto.randomUUID(), stage: 'sessions.list' });
    return NextResponse.json({
      error: 'I’m having a little trouble opening your lessons right now. Please try again in a moment.',
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to start a lesson.' }, { status: 401 });
    const brain = createNerdlyyBrain(undefined, { allowMockProvider: true }, auth);
    const session = await brain.createSession(nerdlyyPrincipal(user.id));
    return NextResponse.json({ session }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    reportServerError('sessions.create_failed', error, { requestId: crypto.randomUUID(), stage: 'sessions.create' });
    return NextResponse.json({
      error: 'I’m having a little trouble starting your lesson right now. Please try again in a moment.',
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
