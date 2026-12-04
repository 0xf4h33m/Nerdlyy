import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { createPathsAdminClient } from '../../../../src/server/paths-admin';
import { readPathsJson } from '../../../../src/server/paths-request';
import { resourcesForPathMilestone } from '../../../../src/features/paths/pathResources';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
export async function GET(_request: NextRequest, { params }: { params: Promise<{ pathId: string }> }) {
  try {
    const { pathId } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(pathId)) return json({ error: 'Learning path not found.' }, 404);
    const db = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) return json({ error: 'Sign in to open this learning path.' }, 401);
    const { data: path, error } = await db.from('nerdlyy_learning_paths').select('id,user_id,title,goal,category,current_level,target_level,weekly_minutes,target_date,pace,requirements,status,assessment,roadmap,roadmap_version,state_version,learner_state,checkpoint,progress_percent,session_summary,total_study_seconds,last_active_at,created_at,updated_at,brain_session_id').eq('id', pathId).eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (!path) return json({ error: 'Learning path not found.' }, 404);
    const storedRoadmap = path.roadmap as { phases?: { milestones?: { title?: string; objectives?: string[]; topics?: string[]; exercises?: string[]; chapters?: { title: string; topics?: string[] }[]; resources?: unknown[] }[] }[] } | null;
    const enrichedRoadmap = storedRoadmap && Array.isArray(storedRoadmap.phases)
      ? { ...storedRoadmap, phases: storedRoadmap.phases.map((phase) => ({ ...phase, milestones: (phase.milestones ?? []).map((milestone) => ({ ...milestone, resources: resourcesForPathMilestone({ title: milestone.title || '', task: (milestone as { task?: string }).task, deliverable: (milestone as { deliverable?: string }).deliverable, objectives: milestone.objectives, topics: milestone.topics, exercises: milestone.exercises, chapters: milestone.chapters }) })) })) }
      : path.roadmap;
    const { data: messages, error: messageError } = path.brain_session_id ? await db.from('nerdlyy_messages').select('role,content,created_at').eq('application_id','nerdlyy-web').eq('tenant_id','default').eq('user_id',user.id).eq('session_id',path.brain_session_id).order('created_at',{ascending:false}).limit(30) : { data: [], error: null };
    if (messageError) throw messageError;
    return json({ path: Object.fromEntries(Object.entries({ ...path, roadmap: enrichedRoadmap }).filter(([key]) => key !== 'brain_session_id')), messages: (messages ?? []).reverse() });
  } catch (error) { console.error('paths.read_failed', error); return json({ error: 'This learning path could not be loaded.' }, 503); }
}
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ pathId: string }> }) {
  if (!isSameOriginRequest(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  try {
    const { pathId } = await params;
    const parsed = await readPathsJson(request, 9000);
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const body = parsed.value;
    if (!/^[0-9a-f-]{36}$/i.test(pathId) || !body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid path update.' }, 400);
    const value = body as Record<string, unknown>;
    if (!Number.isSafeInteger(value.stateVersion)) return json({ error: 'Invalid path state version.' }, 400);
    const db = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) return json({ error: 'Sign in to update this path.' }, 401);
    const adminDb = createPathsAdminClient();
    const isStatusUpdate = ['paused','active'].includes(String(value.status));
    if (!isStatusUpdate) {
      const goal = typeof value.goal === 'string' ? value.goal.trim().slice(0, 2000) : '';
      const targetLevel = typeof value.targetLevel === 'string' ? value.targetLevel.trim().slice(0, 80) : '';
      const weeklyMinutes = Number(value.weeklyMinutes);
      const pace = String(value.pace || '');
      if (goal.length < 10 || targetLevel.length < 2 || !Number.isInteger(weeklyMinutes) || weeklyMinutes < 30 || weeklyMinutes > 3000 || !['relaxed','steady','intensive'].includes(pace)) return json({ error: 'Check your goal, target proficiency, weekly time and pace.' }, 400);
      const { data, error } = await adminDb.rpc('update_nerdlyy_path_goal', { p_path_id: pathId, p_user_id: user.id, p_expected_state_version: value.stateVersion, p_goal: goal, p_target_level: targetLevel, p_weekly_minutes: weeklyMinutes, p_pace: pace });
      if (error) return json({ error: error.code === '40001' ? 'This path changed in another tab. Refresh and try again.' : 'The learning goal could not be updated.' }, error.code === '40001' ? 409 : 503);
      return json({ path: Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'brain_session_id')) });
    }
    const { data, error } = await adminDb.rpc('commit_nerdlyy_path_checkpoint', {
      p_path_id: pathId, p_user_id: user.id, p_expected_state_version: value.stateVersion,
      p_idempotency_key: crypto.randomUUID(), p_event_type: value.status === 'paused' ? 'paused' : 'resumed', p_payload: {},
    });
    if (error) return json({ error: error.code === '40001' ? 'This path changed in another tab. Refresh and try again.' : 'The path could not be updated.' }, error.code === '40001' ? 409 : 503);
    return json({ path: Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'brain_session_id')) });
  } catch { return json({ error: 'The path could not be updated.' }, 503); }
}
