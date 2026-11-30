import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTemporaryPreferences, type UserPreferenceProfile } from '@nerdlyy/brain';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { createPathsAdminClient } from '../../../src/server/paths-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const OBSERVATION_ID = 'user-preferences-v1';

async function readJsonBody(request: NextRequest, maxBytes: number): Promise<{ ok: true; value: unknown } | { ok: false; status: 400 | 413 }> {
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > maxBytes) return { ok: false, status: 413 };
  try { return { ok: true, value: JSON.parse(raw) as unknown }; }
  catch { return { ok: false, status: 400 }; }
}

async function authenticated() {
  const db = await createSupabaseServerClient();
  const { data: { user }, error } = await db.auth.getUser();
  return error || !user ? null : { db, user };
}

export async function GET() {
  try {
    const auth = await authenticated();
    if (!auth) return json({ error: 'Sign in to manage AI memory.' }, 401);
    const selectedColumns = 'observation_id,kind,value,status,source,confidence,created_at,updated_at,category,scope_type,scope_id,origin';
    const preferencesQuery = auth.db.from('nerdlyy_learner_observations').select(selectedColumns)
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', auth.user.id)
      .eq('observation_id', OBSERVATION_ID).maybeSingle();
    const memoriesQuery = auth.db.from('nerdlyy_learner_observations').select(selectedColumns)
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', auth.user.id)
      .neq('observation_id', OBSERVATION_ID).order('updated_at', { ascending: false }).limit(100);
    const [{ data: preferencesRow, error: preferencesError }, { data, error }] = await Promise.all([
      preferencesQuery, memoriesQuery,
    ]);
    if (preferencesError) throw preferencesError;
    if (error) throw error;
    const preferences = sanitizeTemporaryPreferences(preferencesRow?.value) as UserPreferenceProfile;
    const memories = (data ?? []).filter((row) => !(isRecord(row.value) && row.value.deleted === true));
    return json({ preferences, memories });
  } catch (error) {
    console.error('ai_memory.read_failed', error);
    return json({ error: 'Your AI memory could not be loaded.' }, 503);
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  try {
    const auth = await authenticated();
    if (!auth) return json({ error: 'Sign in to update AI preferences.' }, 401);
    const parsed = await readJsonBody(request, 8_192);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'Preference update is too large.' : 'Invalid JSON body.' }, parsed.status);
    const body = parsed.value;
    if (!isRecord(body) || !isRecord(body.preferences)) return json({ error: 'Invalid preference update.' }, 400);
    const incoming = sanitizeTemporaryPreferences(body.preferences) as UserPreferenceProfile;
    const { data: existing, error: readError } = await auth.db.from('nerdlyy_learner_observations')
      .select('value,created_at').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default')
      .eq('user_id', auth.user.id).eq('observation_id', OBSERVATION_ID).maybeSingle();
    if (readError) throw readError;
    const current = isRecord(existing?.value) ? existing.value : {};
    const merged = { ...current, ...incoming };
    const now = new Date().toISOString();
    const admin = createPathsAdminClient();
    const { error } = await admin.from('nerdlyy_learner_observations').upsert({
      application_id: 'nerdlyy-web', tenant_id: 'default', user_id: auth.user.id,
      observation_id: OBSERVATION_ID, kind: 'user-preferences', value: merged,
      status: 'verified', source: 'user-settings', confidence: 1,
      created_at: existing?.created_at ?? now, updated_at: now, expires_at: null,
      category: 'user_profile', scope_type: 'user', scope_id: null, origin: 'explicit',
    }, { onConflict: 'application_id,tenant_id,user_id,observation_id' });
    if (error) throw error;
    if (typeof incoming.language === 'string') {
      const { error: profileError } = await auth.db.from('nerdlyy_profiles')
        .upsert({ user_id: auth.user.id, preferred_language: incoming.language, updated_at: now }, { onConflict: 'user_id' });
      if (profileError) throw profileError;
    }
    return json({ preferences: sanitizeTemporaryPreferences(merged) });
  } catch (error) {
    console.error('ai_memory.preferences_save_failed', error);
    return json({ error: 'Your AI preferences could not be saved.' }, 503);
  }
}

export async function PUT(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  try {
    const auth = await authenticated();
    if (!auth) return json({ error: 'Sign in to edit saved memories.' }, 401);
    const parsed = await readJsonBody(request, 5_000);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'Memory update is too large.' : 'Invalid JSON body.' }, parsed.status);
    const body = parsed.value;
    if (!isRecord(body) || typeof body.observationId !== 'string'
      || !/^[A-Za-z0-9._:-]{8,128}$/.test(body.observationId)
      || body.value === undefined || JSON.stringify(body.value).length > 4_000) {
      return json({ error: 'Invalid memory update.' }, 400);
    }
    const { data: existing, error: readError } = await auth.db.from('nerdlyy_learner_observations')
      .select('status,origin,kind').eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default')
      .eq('user_id', auth.user.id).eq('observation_id', body.observationId).maybeSingle();
    if (readError) throw readError;
    if (!existing || existing.kind === 'user-preferences') return json({ error: 'That memory was not found.' }, 404);
    const now = new Date().toISOString();
    // Editing a note must never promote model-inferred learning evidence into verified mastery.
    const admin = createPathsAdminClient();
    const { data, error } = await admin.from('nerdlyy_learner_observations')
      .update({ value: body.value, source: 'user-edited', origin: 'explicit', updated_at: now })
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', auth.user.id)
      .eq('observation_id', body.observationId).select('observation_id').maybeSingle();
    if (error) throw error;
    if (!data) return json({ error: 'That memory was not found.' }, 404);
    return json({ ok: true });
  } catch (error) {
    console.error('ai_memory.edit_failed', error);
    return json({ error: 'That memory could not be updated.' }, 503);
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  try {
    const auth = await authenticated();
    if (!auth) return json({ error: 'Sign in to delete saved memories.' }, 401);
    const parsed = await readJsonBody(request, 1_000);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'Memory deletion request is too large.' : 'Invalid JSON body.' }, parsed.status);
    const body = parsed.value;
    if (!isRecord(body)) return json({ error: 'Invalid memory deletion.' }, 400);
    if (body.clearConversationMemories !== true && typeof body.observationId === 'string' && /^[A-Za-z0-9._:-]{8,128}$/.test(body.observationId)) {
      if (body.observationId === OBSERVATION_ID) return json({ error: 'Edit memory preferences in the settings controls.' }, 400);
    } else if (body.clearConversationMemories !== true) return json({ error: 'Choose a valid memory to delete.' }, 400);
    const admin = createPathsAdminClient();
    const { data, error } = await admin.from('nerdlyy_learner_observations').update({
      value: { deleted: true }, source: 'user-deleted', origin: 'explicit', updated_at: new Date().toISOString(),
    }).eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', auth.user.id)
      .match(body.clearConversationMemories === true ? { category: 'conversation' } : { observation_id: body.observationId }).select('observation_id');
    if (error) throw error;
    if (body.clearConversationMemories !== true && !data?.length) return json({ error: 'That memory was not found.' }, 404);
    return json({ ok: true });
  } catch (error) {
    console.error('ai_memory.delete_failed', error);
    return json({ error: 'The selected memories could not be deleted.' }, 503);
  }
}
