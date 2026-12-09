import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { createPathsAdminClient } from '../../../../src/server/paths-admin';
import { readBoundedJson } from '../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
async function requireAdmin(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return null;
  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  return !error && data === true ? auth : null;
}
async function GET__impl(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const db = createPathsAdminClient();
  const { data, error } = await db.from('nerdlyy_admin_announcements')
    .select('id,title,body,recipient_count,created_at')
    .order('created_at', { ascending: false }).limit(100);
  if (error) return reply({ error: 'Announcements could not be loaded. Apply the admin inbox migration.' }, 503);
  return reply({ ok: true, messages: (data ?? []).map((row) => ({
    id: row.id, title: row.title, body: row.body, recipients: row.recipient_count, created_at: row.created_at,
  })) });
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('admin.notifications_read_failed', error);
    return reply({ error: 'The message center could not be loaded.' }, 503);
  }
}

async function POST__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await requireAdmin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const parsed = await readBoundedJson(request, 4_096);
  if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'Message is too large.' : 'Invalid request.' }, parsed.status);
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request.' }, 400);
  const value = body as Record<string, unknown>;
  const title = typeof value.title === 'string' ? value.title.trim() : '';
  const message = typeof value.body === 'string' ? value.body.trim() : '';
  const userId = typeof value.userId === 'string' ? value.userId : '';
  const broadcast = value.broadcast === true;
  if (title.length < 3 || title.length > 120 || message.length > 240 || message.length < 1) {
    return reply({ error: 'Use a title of 3–120 characters and a message of 1–240 characters.' }, 400);
  }
  if (broadcast === Boolean(userId) || (userId && !/^[0-9a-f-]{36}$/i.test(userId))) {
    return reply({ error: 'Choose either all learners or one valid learner account.' }, 400);
  }
  const db = createPathsAdminClient();
  try {
    let recipients: string[] = [];
    if (broadcast) {
      for (let page = 1; page <= 100; page += 1) {
        const { data, error } = await db.auth.admin.listUsers({ page, perPage: 500 });
        if (error) throw error;
        const ids = data.users.map((user) => user.id);
        recipients.push(...ids);
        if (ids.length < 500) break;
      }
    } else {
      const { data, error } = await db.auth.admin.getUserById(userId);
      if (error || !data.user) return reply({ error: 'The selected learner account was not found.' }, 404);
      recipients = [userId];
    }
    if (!recipients.length) return reply({ error: 'There are no learner accounts to notify.' }, 400);
    const { data: announcement, error: announcementError } = await db.from('nerdlyy_admin_announcements')
      .insert({ title, body: message, recipient_count: recipients.length, created_by: auth.user.id })
      .select('id').single();
    if (announcementError || !announcement) throw announcementError ?? new Error('Announcement record was not created.');
    try {
      for (let index = 0; index < recipients.length; index += 500) {
        const rows = recipients.slice(index, index + 500).map((id) => ({
          user_id: id, kind: 'announcement' as const, title, body: message, announcement_id: announcement.id,
        }));
        const { error } = await db.from('nerdlyy_connect_notifications').insert(rows);
        if (error) throw error;
      }
    } catch (error) {
      await db.from('nerdlyy_connect_notifications').delete().eq('announcement_id', announcement.id);
      await db.from('nerdlyy_admin_announcements').delete().eq('id', announcement.id);
      throw error;
    }
    return reply({ ok: true, sent: recipients.length });
  } catch (error) {
    console.error('admin.announcement_send_failed', error);
    return reply({ error: 'The notification could not be sent. Check the database connection and retry.' }, 503);
  }
}
export async function POST(request: NextRequest) {
  try {
    return await POST__impl(request);
  } catch (error) {
    console.error('admin.notifications_send_failed', error);
    return reply({ error: 'The announcement could not be sent.' }, 503);
  }
}

async function DELETE__impl(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const auth = await requireAdmin(request);
  if (!auth) return reply({ error: 'Administrator access is required.' }, 404);
  const parsed = await readBoundedJson(request, 1_024);
  if (!parsed.ok) return reply({ error: 'Invalid request.' }, parsed.status);
  const body = parsed.value;
  const value = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const id = typeof value.id === 'string' ? value.id : '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: 'A valid announcement ID is required.' }, 400);
  const db = createPathsAdminClient();
  const { error } = await db.from('nerdlyy_admin_announcements').delete().eq('id', id);
  if (error) return reply({ error: 'Could not delete this announcement.' }, 503);
  return reply({ ok: true });
}
export async function DELETE(request: NextRequest) {
  try {
    return await DELETE__impl(request);
  } catch (error) {
    console.error('admin.notifications_delete_failed', error);
    return reply({ error: 'The announcement could not be removed.' }, 503);
  }
}
