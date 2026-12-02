import { createClient } from '@supabase/supabase-js';
import { createHmac } from 'node:crypto';
import { createPathsAdminClient } from '../../../src/server/paths-admin';
import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../src/server/request-supabase';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { readBoundedJson } from '../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const parsed = await readBoundedJson(request, 8_192);
  if (!parsed.ok) return reply({ error: parsed.status === 413 ? 'Your report is too large.' : 'Invalid request.' }, parsed.status);
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid report.' }, 400);
  const value = body as Record<string, unknown>;
  const kind = typeof value.kind === 'string' ? value.kind : '';
  const message = typeof value.message === 'string' ? value.message.trim() : '';
  const contactMethod = typeof value.contactMethod === 'string' ? value.contactMethod.trim() : '';
  const contactValue = typeof value.contactValue === 'string' ? value.contactValue.trim() : '';
  const allowedContactMethods = ['', 'Email', 'Phone / WhatsApp', 'Instagram', 'Discord', 'Other'];
  if (!['bug', 'idea', 'other'].includes(kind)) return reply({ error: 'Choose Bug, Idea or Other.' }, 400);
  if (message.length < 10 || message.length > 4000) return reply({ error: 'Write between 10 and 4,000 characters.' }, 400);
  if (!allowedContactMethods.includes(contactMethod)) return reply({ error: 'Choose a supported contact method.' }, 400);
  if (contactValue.length > 254 || (contactMethod && !contactValue)) return reply({ error: 'Add your contact detail or choose No reply needed.' }, 400);
  if (!contactMethod && contactValue) return reply({ error: 'Choose how you would like us to contact you.' }, 400);
  if (contactMethod === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)) return reply({ error: 'Enter a valid email address.' }, 400);
  const auth = await getRequestSupabase(request);
  const quotaSecret = process.env.GUEST_QUOTA_HMAC_SECRET?.trim();
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const address = request.headers.get('x-real-ip')?.trim() || forwarded || (process.env.NODE_ENV !== 'production' ? 'local-development-client' : null);
  if (!quotaSecret || quotaSecret.length < 32 || !address) {
    return reply({ error: 'Feedback protection is temporarily unavailable. Please try again later.' }, 503);
  }
  const fingerprint = createHmac('sha256', quotaSecret).update(address.slice(0, 128)).digest('hex');
  const messageHash = createHmac('sha256', quotaSecret).update(message.toLowerCase().replace(/\s+/g, ' ')).digest('hex');
  try {
    const limiter = createPathsAdminClient();
    const { data: quota, error: quotaError } = await limiter.rpc('consume_nerdlyy_feedback_quota', {
      p_fingerprint: fingerprint,
      p_user_id: auth?.user.id ?? null,
      p_message_hash: messageHash,
    });
    if (quotaError || !quota || typeof quota !== 'object' || Array.isArray(quota)) {
      console.error('feedback.rate_limit_unavailable', quotaError);
      return reply({ error: 'Feedback protection is temporarily unavailable. Please try again later.' }, 503);
    }
    const quotaResult = quota as Record<string, unknown>;
    if (quotaResult.allowed !== true) {
      const retryAfter = Math.max(1, Math.min(86_400, Number(quotaResult.retryAfterSeconds) || 60));
      const reason = quotaResult.reason === 'duplicate' ? 'This message was already sent. Please wait before sending it again.'
        : quotaResult.reason === 'daily' ? 'You have reached the feedback limit for today. Please try again tomorrow.'
          : 'You have sent several reports recently. Please wait before sending another.';
      return NextResponse.json({ error: reason }, { status: 429, headers: { 'Cache-Control': 'private, no-store', 'Retry-After': String(retryAfter) } });
    }
  } catch (error) {
    console.error('feedback.rate_limit_unavailable', error);
    return reply({ error: 'Feedback protection is temporarily unavailable. Please try again later.' }, 503);
  }
  const config = getSupabasePublicEnv();
  if (!auth && !config) return reply({ error: 'Feedback is temporarily unavailable.' }, 503);
  const client = auth?.supabase ?? createClient(config!.url, config!.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const page = typeof value.page === 'string' ? value.page.slice(0, 300) : '';
  const { error } = await client.from('feedback').insert({ kind, message, contact_method: contactMethod, contact_value: contactValue, email: contactMethod === 'Email' ? contactValue : '', page, user_id: auth?.user.id ?? null });
  if (error) {
    console.error('feedback.submit_failed', error);
    return reply({ error: 'Your report could not be saved right now. Please try again.' }, 503);
  }
  return reply({ ok: true });
}
