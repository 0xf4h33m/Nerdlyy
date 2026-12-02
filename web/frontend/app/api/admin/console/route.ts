import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

async function requireAdmin(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, true);
  if (!auth) return { auth: null, response: reply({ error: 'Sign in to continue.' }, 401) };
  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (error || data !== true) return { auth: null, response: reply({ error: 'Administrator access is required.' }, 404) };
  return { auth, response: null };
}

export async function GET(request: NextRequest) {
  try {
    const { auth, response } = await requireAdmin(request);
    if (response || !auth) return response;
    const query = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 100);
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get('limit')) || 30));
    const offset = Math.min(100_000, Math.max(0, Number(request.nextUrl.searchParams.get('offset')) || 0));
    const { data, error } = await auth.supabase.rpc('get_nerdlyy_admin_console', {
      p_query: query,
      p_limit: limit,
      p_offset: offset,
    });
    if (error) {
      console.error('admin.console_read_failed', error);
      return reply({ error: 'The admin console could not load its data.' }, error.code === '42501' ? 404 : 503);
    }
    const { data: guestAiPolicy, error: policyError } = await auth.supabase.rpc('get_nerdlyy_guest_ai_policy');
    const baseConsole = data && typeof data === 'object' && !Array.isArray(data)
      ? data as Record<string, unknown>
      : {};
    return reply({
      ok: true,
      console: { ...baseConsole, guestAiPolicy: policyError ? null : guestAiPolicy },
      guestAiPolicyAvailable: !policyError,
    });
  } catch (error) {
    console.error('admin.console_read_failed', error);
    return reply({ error: 'The admin console could not load its data.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'The admin action is too large.' : 'Invalid JSON request.' }, parsed.status);
    const body = parsed.value;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid admin action.' }, 400);

    const { auth, response } = await requireAdmin(request);
    if (response || !auth) return response;
    const value = body as Record<string, unknown>;
    const action = typeof value.action === 'string' ? value.action : '';
    let data: unknown = null;
    let error: { code?: string; message?: string } | null = null;

    if (action === 'suspend' || action === 'reinstate') {
      if (typeof value.userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.userId)) {
        return reply({ error: 'A valid user ID is required.' }, 400);
      }
      const hours = action === 'suspend'
        ? Math.max(1, Math.min(876000, Number(value.hours) || 168))
        : null;
      const result = await auth.supabase.rpc('admin_set_nerdlyy_user_ban', {
        p_user_id: value.userId,
        p_banned: action === 'suspend',
        p_hours: hours,
      });
      data = result.data;
      error = result.error;
    } else if (action === 'reset-ai-quota') {
      if (typeof value.userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.userId)) {
        return reply({ error: 'A valid user ID is required.' }, 400);
      }
      const result = await auth.supabase.rpc('admin_reset_nerdlyy_user_ai_quota', { p_user_id: value.userId });
      data = result.data;
      error = result.error;
    } else if (action === 'delete-user') {
      if (typeof value.userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.userId)
        || typeof value.confirmEmail !== 'string' || value.confirmEmail.length > 254) {
        return reply({ error: 'The user ID and exact account email confirmation are required.' }, 400);
      }
      const result = await auth.supabase.rpc('admin_delete_nerdlyy_user', {
        p_user_id: value.userId,
        p_confirm_email: value.confirmEmail,
      });
      data = result.data;
      error = result.error;
    } else if (action === 'grant-admin' || action === 'revoke-admin') {
      const email = typeof value.email === 'string' ? value.email.trim().slice(0, 254) : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: 'Enter a valid admin email address.' }, 400);
      const result = await auth.supabase.rpc('admin_set_nerdlyy_admin_email', {
        p_email: email,
        p_grant: action === 'grant-admin',
      });
      data = result.data;
      error = result.error;
    } else if (action === 'update-guest-ai-policy') {
      if (typeof value.enabled !== 'boolean'
        || typeof value.requestsPerMinute !== 'number'
        || typeof value.requestsPerDay !== 'number'
        || !Number.isSafeInteger(value.requestsPerMinute)
        || !Number.isSafeInteger(value.requestsPerDay)) {
        return reply({ error: 'Enter valid guest AI policy settings.' }, 400);
      }
      const requestsPerMinute = value.requestsPerMinute;
      const requestsPerDay = value.requestsPerDay;
      if (requestsPerMinute < 1 || requestsPerMinute > 60
        || requestsPerDay < 1 || requestsPerDay > 1000
        || requestsPerMinute > requestsPerDay) {
        return reply({ error: 'Per-minute requests must be 1–60 and no greater than the 1–1,000 daily limit.' }, 400);
      }
      const result = await auth.supabase.rpc('admin_update_nerdlyy_guest_ai_policy', {
        p_enabled: value.enabled,
        p_requests_per_minute: requestsPerMinute,
        p_requests_per_day: requestsPerDay,
      });
      data = result.data;
      error = result.error;
    } else if (action === 'close-arena-room') {
      const code = typeof value.code === 'string' ? value.code.toUpperCase() : '';
      if (!/^[A-Z0-9]{6}$/.test(code)) return reply({ error: 'Enter a valid six-character Arena room code.' }, 400);
      const result = await auth.supabase.rpc('admin_close_nerdlyy_arena_room', { p_room_code: code });
      data = result.data;
      error = result.error;
    } else {
      return reply({ error: 'Unknown admin action.' }, 400);
    }

    if (error) {
      const status = error.code === '42501' ? 403
        : error.code === 'P0002' ? 404
          : error.code === '22023' || error.code === '23514' ? 400 : 503;
      return reply({ error: error.message || 'The admin action failed.' }, status);
    }
    return reply({ ok: true, data });
  } catch (error) {
    console.error('admin.console_action_failed', error);
    return reply({ error: 'The admin action could not be completed.' }, 503);
  }
}
