import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { createPathsAdminClient } from '../../../../src/server/paths-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function GET__impl(request: NextRequest) {
  const auth = await getRequestSupabase(request);
  if (!auth) return reply({ error: 'Sign in to continue.' }, 401);

  const { data: isAdmin, error: accessError } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (accessError || isAdmin !== true) return reply({ error: 'Administrator access is required.' }, 404);

  const hmacReady = (process.env.GUEST_QUOTA_HMAC_SECRET?.trim().length ?? 0) >= 32;
  const aiReady = Boolean(
    process.env.GROQ_API_KEY?.trim()
    || process.env.GEMINI_API_KEY?.trim()
    || (process.env.MODEL_PROVIDER?.trim() && process.env.MODEL_API_KEY?.trim()),
  );

  try {
    const db = createPathsAdminClient();
    const [announcements, rateEvents, notifications] = await Promise.all([
      db.from('nerdlyy_admin_announcements').select('*', { count: 'exact', head: true }),
      db.from('nerdlyy_feedback_rate_events').select('*', { count: 'exact', head: true }),
      db.from('nerdlyy_connect_notifications').select('*', { count: 'exact', head: true }),
    ]);

    const checks = [
      {
        key: 'database',
        label: 'Supabase database',
        status: announcements.error || notifications.error ? 'degraded' : 'healthy',
        detail: announcements.error || notifications.error
          ? 'The server could not verify all required application tables.'
          : 'The database and application notification tables responded successfully.',
      },
      {
        key: 'feedback',
        label: 'Feedback anti-abuse',
        status: rateEvents.error || !hmacReady ? 'degraded' : 'healthy',
        detail: rateEvents.error
          ? 'The feedback rate-limit ledger is unavailable.'
          : !hmacReady
            ? 'The server-side HMAC secret is missing or too short.'
            : 'Rate-limit storage and request fingerprint protection are configured.',
      },
      {
        key: 'announcements',
        label: 'Admin announcements',
        status: announcements.error ? 'degraded' : 'healthy',
        detail: announcements.error
          ? 'Announcement storage could not be queried.'
          : 'Announcement records are available to the server.',
      },
      {
        key: 'notifications',
        label: 'Connect notifications',
        status: notifications.error ? 'degraded' : 'healthy',
        detail: notifications.error
          ? 'Connect notification storage could not be queried.'
          : 'The notification delivery table is reachable.',
      },
      {
        key: 'ai',
        label: 'AI provider',
        status: aiReady ? 'healthy' : 'degraded',
        detail: aiReady
          ? 'At least one supported AI provider is configured.'
          : 'No supported AI provider key is configured on this server.',
      },
    ] as const;

    return reply({
      ok: checks.every((check) => check.status === 'healthy'),
      checks,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('admin.health_check_failed', error);
    return reply({
      ok: false,
      error: 'The health check could not reach the server database.',
    }, 503);
  }
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('admin.health_failed', error);
    return reply({ error: 'System health could not be loaded.' }, 503);
  }
}
