import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) { return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
async function admin(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return null;
  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  return !error && data === true ? auth : null;
}
export async function GET(request: NextRequest) {
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const { data, error } = await auth.supabase.from('feedback').select('id,user_id,kind,message,page,email,contact_method,contact_value,status,created_at').order('created_at', { ascending: false }).limit(100);
  if (error) return reply({ error: 'Feedback inbox could not be loaded.' }, 503);
  return reply({ ok: true, reports: data ?? [] });
}
export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 2048) return reply({ error: 'Invalid request.' }, 413);
  let body: unknown;
  try { body = JSON.parse(raw) as unknown; } catch { return reply({ error: 'Invalid request.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  const value = body as Record<string, unknown>;
  if (typeof value.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.id) || !['open', 'closed'].includes(String(value.status))) return reply({ error: 'Invalid feedback update.' }, 400);
  const { error } = await auth.supabase.from('feedback').update({ status: value.status }).eq('id', value.id);
  if (error) return reply({ error: 'Could not update this report.' }, 503);
  return reply({ ok: true });
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await admin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 1024) return reply({ error: 'Invalid request.' }, 413);
  let body: unknown;
  try { body = JSON.parse(raw) as unknown; } catch { return reply({ error: 'Invalid request.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  const id = (body as Record<string, unknown>).id;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: 'A valid message ID is required.' }, 400);
  const { error } = await auth.supabase.from('feedback').delete().eq('id', id);
  if (error) return reply({ error: 'Could not delete this message.' }, 503);
  return reply({ ok: true });
}
