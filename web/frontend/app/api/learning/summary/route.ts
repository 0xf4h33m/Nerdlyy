import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to view authoritative learning progress.' }, { status: 401 });
  const { data, error } = await auth.supabase.rpc('get_nerdlyy_learning_summary');
  if (error) {
    console.error('learning.summary_read_failed', error);
    return NextResponse.json({ error: 'Verified learning progress is not available yet.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return NextResponse.json({ summary: data }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  }
  const auth = await getRequestSupabase(request);
  if (!auth) return NextResponse.json({ error: 'Sign in to view authoritative learning progress.' }, { status: 401 });
  const parsed = await readBoundedJson(request, 1_024);
  if (!parsed.ok || typeof parsed.value !== 'object' || parsed.value === null || Array.isArray(parsed.value)) {
    return NextResponse.json({ error: 'Invalid learning preferences.' }, { status: 400 });
  }
  const timezone = (parsed.value as Record<string, unknown>).timezone;
  if (typeof timezone === 'string' && timezone.length <= 80) {
    const { error: timezoneError } = await auth.supabase.rpc('set_nerdlyy_learning_timezone', { p_timezone: timezone });
    if (timezoneError) {
      return NextResponse.json({ error: 'Your learning timezone could not be saved.' }, { status: 400 });
    }
  }
  const { data, error } = await auth.supabase.rpc('get_nerdlyy_learning_summary');
  if (error) {
    console.error('learning.summary_read_failed', error);
    return NextResponse.json({ error: 'Verified learning progress is not available yet.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return NextResponse.json({ summary: data }, { headers: { 'Cache-Control': 'private, no-store' } });
}
