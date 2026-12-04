import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const db = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view Focus.' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
    const [goals, tasks, sessions, activeSession, milestones] = await Promise.all([
      db.from('nerdlyy_focus_goals').select('id,title,subject,goal_type,target_date,status').eq('user_id', user.id).eq('status', 'active').order('target_date', { ascending: true }).limit(3),
      db.from('nerdlyy_focus_tasks').select('id,title,subject,due_at,goal_id,status,completed_at').eq('user_id', user.id).order('due_at', { ascending: true, nullsFirst: false }).limit(500),
      db.from('nerdlyy_focus_sessions').select('id,session_type,started_at,elapsed_seconds,running_since,status').eq('user_id', user.id).in('session_type', ['focus','custom','stopwatch']).gte('started_at', new Date(Date.now() - 8 * 86400000).toISOString()).order('started_at', { ascending: false }).limit(100),
      db.from('nerdlyy_focus_sessions').select('id,status').eq('user_id', user.id).in('status', ['active','paused']).maybeSingle(),
      db.from('nerdlyy_focus_milestones').select('id,goal_id,completed_at').eq('user_id', user.id).limit(500),
    ]);
    const error = goals.error || tasks.error || sessions.error || activeSession.error || milestones.error;
    if (error) throw error;
    return NextResponse.json({ goals: goals.data ?? [], tasks: tasks.data ?? [], sessions: sessions.data ?? [], activeSession: activeSession.data ?? null, milestones: milestones.data ?? [] }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('focus.summary_failed', error);
    return NextResponse.json({ error: 'Focus summary is unavailable.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
