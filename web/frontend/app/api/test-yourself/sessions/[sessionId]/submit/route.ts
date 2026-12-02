import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../../../src/server/request-origin';
import { isRecord } from '../../../../../../src/server/test-yourself';
import { readBoundedJson } from '../../../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to submit your test.' }, { status: 401 });
  const { sessionId } = await params;
  const parsed = await readBoundedJson(request, 64_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.value;
  if (!isRecord(body) || !isRecord(body.answers) || JSON.stringify(body.answers).length > 60_000) {
    return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 });
  }
  const { data, error } = await auth.supabase.rpc('submit_nerdlyy_test', { p_session_id: sessionId, p_answers: body.answers });
  if (error) return NextResponse.json({ error: 'Your test could not be submitted.' }, { status: 503 });
  if (isRecord(data) && data.status === 'expired') {
    return NextResponse.json({ code: 'TEST_EXPIRED', error: 'Time expired. This attempt has been closed without a grade.' }, { status: 409, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return NextResponse.json({ result: data }, { headers: { 'Cache-Control': 'private, no-store' } });
}
