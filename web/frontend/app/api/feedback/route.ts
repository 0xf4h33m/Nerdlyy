import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../src/server/request-supabase';
import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';
import { isSameOriginRequest } from '../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 8_192) return reply({ error: 'Your report is too large.' }, 413);
  let body: unknown;
  try { body = JSON.parse(raw) as unknown; } catch { return reply({ error: 'Invalid request.' }, 400); }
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
