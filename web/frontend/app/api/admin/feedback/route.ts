import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) { return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
async function admin(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return null;
  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  return !error && data === true ? auth : null;
}
async function GET__impl(request: NextRequest) {
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const { data, error } = await auth.supabase.from('feedback').select('id,user_id,kind,message,page,email,contact_method,contact_value,status,created_at').order('created_at', { ascending: false }).limit(100);
  if (error) return reply({ error: 'Feedback inbox could not be loaded.' }, 503);
  return reply({ ok: true, reports: data ?? [] });
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('admin.feedback_inbox_failed', error);
    return NextResponse.json({ error: 'The feedback inbox could not be loaded.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}

async function PATCH__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const parsed = await readBoundedJson(request, 2_048);
  if (!parsed.ok) return reply({ error: 'Invalid request.' }, parsed.status);
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  const value = body as Record<string, unknown>;
  if (typeof value.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.id) || !['open', 'closed'].includes(String(value.status))) return reply({ error: 'Invalid feedback update.' }, 400);
  const { error } = await auth.supabase.from('feedback').update({ status: value.status }).eq('id', value.id);
  if (error) return reply({ error: 'Could not update this report.' }, 503);
  return reply({ ok: true });
}
export async function PATCH(request: NextRequest) {
  try {
    return await PATCH__impl(request);
  } catch (error) {
    console.error('admin.feedback_update_failed', error);
    return NextResponse.json({ error: 'The feedback update could not be completed.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}


async function DELETE__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const parsed = await readBoundedJson(request, 1_024);
  if (!parsed.ok) return reply({ error: 'Invalid request.' }, parsed.status);
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  const id = (body as Record<string, unknown>).id;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: 'A valid message ID is required.' }, 400);
  const { error } = await auth.supabase.from('feedback').delete().eq('id', id);
  if (error) return reply({ error: 'Could not delete this message.' }, 503);
  return reply({ ok: true });
}
export async function DELETE(request: NextRequest) {
  try {
    return await DELETE__impl(request);
  } catch (error) {
    console.error('admin.feedback_delete_failed', error);
    return NextResponse.json({ error: 'The feedback item could not be removed.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
