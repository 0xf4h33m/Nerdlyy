import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { isRecord } from '../../../../../src/server/test-yourself';
import { readBoundedJson } from '../../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  const { sessionId } = await params;
  const { data, error } = await auth.supabase.rpc('get_nerdlyy_test_session_view', { p_session_id: sessionId });
  if (error || !isRecord(data) || !isRecord(data.session) || !Array.isArray(data.questions)) return NextResponse.json({ error: 'Test session not found.' }, { status: 404 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to save your answers.' }, { status: 401 });
  const { sessionId } = await params;
  const parsed = await readBoundedJson(request, 64_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.value;
  if (!isRecord(body) || !isRecord(body.answers) || JSON.stringify(body.answers).length > 60_000) {
    return NextResponse.json({ error: 'Invalid answer data.' }, { status: 400 });
  }
  const { data, error } = await auth.supabase.rpc('save_nerdlyy_test_answers', { p_session_id: sessionId, p_answers: body.answers });
  if (error) return NextResponse.json({ error: 'Answers could not be saved.' }, { status: 503 });
  if (data !== true) return NextResponse.json({ error: 'This test is no longer active.' }, { status: 409 });
  return NextResponse.json({ saved: true }, { headers: { 'Cache-Control': 'no-store' } });
}
