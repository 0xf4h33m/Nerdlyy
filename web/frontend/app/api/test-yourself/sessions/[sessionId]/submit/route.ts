import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../../../src/server/request-origin';
import { isRecord } from '../../../../../../src/server/test-yourself';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to submit your test.' }, { status: 401 });
  const { sessionId } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 }); }
  if (!isRecord(body) || !isRecord(body.answers) || JSON.stringify(body.answers).length > 60_000) {
    return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 });
  }
  const { data, error } = await auth.supabase.rpc('submit_nerdlyy_test', { p_session_id: sessionId, p_answers: body.answers });
  if (error) {
    const expired = error.code === 'P0001';
    return NextResponse.json({ error: expired ? 'Time expired. Your test has been closed.' : 'Your test could not be submitted.' }, { status: expired ? 409 : 503 });
  }
  return NextResponse.json({ result: data }, { headers: { 'Cache-Control': 'private, no-store' } });
}
