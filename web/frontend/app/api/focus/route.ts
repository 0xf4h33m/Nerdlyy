import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../src/server/request-origin';
import { readBoundedJson } from '../../../src/server/request-body';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const T = { goals: 'nerdlyy_focus_goals', milestones: 'nerdlyy_focus_milestones', tasks: 'nerdlyy_focus_tasks', sessions: 'nerdlyy_focus_sessions' } as const;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const clean = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const idOk = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/iu.test(v);
const dateOk = (v: unknown): v is string => { if (typeof v !== 'string' || v.length !== 10 || v[4] !== '-' || v[7] !== '-') return false; const date = new Date(v + 'T00:00:00.000Z'); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === v; };
const parseFocusInstant = (value: unknown): number | null => {
  if (typeof value !== 'string' || !value.trim()) return null;
  const raw = value.trim();
  if (dateOk(raw)) return Date.parse(raw + 'T12:00:00.000Z');
  if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/iu.test(raw)) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
const subjects = ['physics', 'mathematics', 'computer_science', 'general', 'custom'] as const;
const priorities = ['low', 'medium', 'high'] as const;
const resourceUrlOk = (v: unknown): v is string => typeof v === 'string' && v.length <= 240 && v.startsWith('/') && !v.startsWith('//')
  && (['/physics/', '/maths/', '/computer/', '/labs/'].some((prefix) => v.startsWith(prefix))
    || v === '/test-yourself' || v.startsWith('/test-yourself/') || v === '/classroom');
async function getIdentity() {
  const db = await createSupabaseServerClient();
  const { data: { user }, error } = await db.auth.getUser();
  return error || !user ? null : { db, user };
}
async function readBody(request: NextRequest, max = 12000) {
  if (!isSameOriginRequest(request)) return { error: json({ error: 'Cross-origin requests are not allowed.' }, 403) };
  const parsed = await readBoundedJson(request, max);
  if (!parsed.ok) return { error: json({ error: parsed.error }, parsed.status) };
  if (!parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) return { error: json({ error: 'Enter valid Focus details.' }, 400) };
  return { body: parsed.value as Record<string, unknown> };
}

export async function GET() {
  try {
    const auth = await getIdentity();
    if (!auth) return json({ error: 'Sign in to use Nerdlyy Focus.' }, 401);
    const { db, user } = auth;
    const [goals, milestones, tasks, sessions, activeSession] = await Promise.all([
      db.from(T.goals).select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
      db.from(T.milestones).select('*').eq('user_id', user.id).order('position').limit(500),
      db.from(T.tasks).select('*').eq('user_id', user.id).order('position').order('created_at', { ascending: false }).limit(500),
      db.from(T.sessions).select('*').eq('user_id', user.id).order('started_at', { ascending: false }).limit(250),
      db.from(T.sessions).select('*').eq('user_id', user.id).in('status', ['active', 'paused']).order('started_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    const error = goals.error || milestones.error || tasks.error || sessions.error || activeSession.error;
    if (error) throw error;
    return json({ goals: goals.data ?? [], milestones: milestones.data ?? [], tasks: tasks.data ?? [],
      sessions: sessions.data ?? [], activeSession: activeSession.data ?? null });
  } catch (error) {
    console.error('focus.read_failed', error);
    return json({ error: 'Focus data could not be loaded. Check that its database migration is applied.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  const parsed = await readBody(request, 24000);
  if (parsed.error) return parsed.error;
  const body = parsed.body!;
  try {
    const auth = await getIdentity();
    if (!auth) return json({ error: 'Sign in before saving Focus data.' }, 401);
    const { db, user } = auth;
    const operation = clean(body.operation, 32);

    if (operation === 'goal' || operation === 'goal_with_plan') {
      const title = clean(body.title, 120), description = clean(body.description, 2000);
      const subject = subjects.includes(body.subject as typeof subjects[number]) ? body.subject : 'general';
      const goalType = ['daily','weekly','monthly','long_term','custom'].includes(String(body.goalType)) ? body.goalType : 'custom';
      const priority = priorities.includes(body.priority as typeof priorities[number]) ? body.priority : 'medium';
      const startDate = body.startDate == null || body.startDate === '' ? new Date().toISOString().slice(0, 10) : dateOk(body.startDate) ? body.startDate : undefined;
      const targetDate = body.targetDate == null || body.targetDate === '' ? null : dateOk(body.targetDate) ? body.targetDate : undefined;
      const estimated = body.estimatedMinutes == null || body.estimatedMinutes === '' ? null : Number(body.estimatedMinutes);
      if (title.length < 3 || startDate === undefined || targetDate === undefined || (targetDate && targetDate < startDate)
        || (estimated !== null && (!Number.isInteger(estimated) || estimated < 1 || estimated > 100000))) {
        return json({ error: 'Check the goal title, dates and estimated study time.' }, 400);
      }
      const { data: goal, error } = await db.from(T.goals).insert({ user_id: user.id, title, description, subject,
        goal_type: goalType, start_date: startDate, target_date: targetDate, priority, estimated_minutes: estimated, status: 'active' }).select('*').single();
      if (error) throw error;

      if (operation === 'goal_with_plan') {
        const rawMilestones = Array.isArray(body.milestones) ? body.milestones.slice(0, 20) : [];
        const rawTasks = Array.isArray(body.tasks) ? body.tasks.slice(0, 60) : [];
        const milestones = rawMilestones.flatMap((value, i) => {
          if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
          const row = value as Record<string, unknown>, name = clean(row.title, 180);
          return name.length < 2 ? [] : [{ user_id: user.id, goal_id: goal.id, title: name,
            description: clean(row.description, 1000), position: i, due_date: dateOk(row.dueDate) ? row.dueDate : null }];
        });
        const insertedMilestones = milestones.length ? await db.from(T.milestones).insert(milestones).select('*') : { data: [], error: null };
        const rollbackGoalPlan = async () => {
          const tasksCleanup = await db.from(T.tasks).delete().eq('goal_id', goal.id).eq('user_id', user.id);
          if (tasksCleanup.error) console.error('focus.plan_task_rollback_failed', tasksCleanup.error);
          const milestonesCleanup = await db.from(T.milestones).delete().eq('goal_id', goal.id).eq('user_id', user.id);
          if (milestonesCleanup.error) console.error('focus.plan_milestone_rollback_failed', milestonesCleanup.error);
          const goalCleanup = await db.from(T.goals).delete().eq('id', goal.id).eq('user_id', user.id);
          if (goalCleanup.error) console.error('focus.plan_goal_rollback_failed', goalCleanup.error);
        };
        if (insertedMilestones.error) {
          await rollbackGoalPlan();
          throw insertedMilestones.error;
        }
        const tasks = rawTasks.flatMap((value, i) => {
          if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
          const row = value as Record<string, unknown>, name = clean(row.title, 180);
          if (name.length < 2) return [];
          const milestone = Number.isInteger(row.milestoneIndex) ? insertedMilestones.data?.[Number(row.milestoneIndex)] : null;
          const rowSubject = subjects.includes(row.subject as typeof subjects[number]) ? row.subject : subject;
          return [{ user_id: user.id, goal_id: goal.id, milestone_id: milestone?.id ?? null, title: name,
            description: clean(row.description, 2000), subject: rowSubject, priority, status: 'open', position: i,
            estimated_minutes: Number.isInteger(row.estimatedMinutes) ? Math.max(1, Math.min(720, Number(row.estimatedMinutes))) : 25,
            due_at: dateOk(row.dueDate) ? new Date(row.dueDate + 'T12:00:00.000Z').toISOString() : null,
            resource_type: ['lesson','lab','assessment','classroom'].includes(String(row.resourceType)) ? row.resourceType : null,
            resource_id: clean(row.resourceId, 120) || null, resource_url: resourceUrlOk(row.resourceUrl) ? row.resourceUrl : null }];
        });
        const insertedTasks = tasks.length ? await db.from(T.tasks).insert(tasks).select('*') : { data: [], error: null };
        if (insertedTasks.error) {
          await rollbackGoalPlan();
          throw insertedTasks.error;
        }
        return json({ goal, milestones: insertedMilestones.data ?? [], tasks: insertedTasks.data ?? [] }, 201);
      }
      return json({ goal }, 201);
    }

    if (operation === 'milestone') {
      if (!idOk(body.goalId)) return json({ error: 'Choose a valid goal.' }, 400);
      const title = clean(body.title, 180);
      if (title.length < 2) return json({ error: 'Milestone title must be at least 2 characters.' }, 400);
      const { data, error } = await db.from(T.milestones).insert({ user_id: user.id, goal_id: body.goalId, title,
        description: clean(body.description, 1000), due_date: dateOk(body.dueDate) ? body.dueDate : null,
        position: Number.isInteger(body.position) ? Math.max(0, Math.min(1000, Number(body.position))) : 0 }).select('*').single();
      if (error) throw error;
      return json({ milestone: data }, 201);
    }

    if (operation === 'task') {
      const title = clean(body.title, 180), subject = subjects.includes(body.subject as typeof subjects[number]) ? body.subject : 'general';
      const priority = priorities.includes(body.priority as typeof priorities[number]) ? body.priority : 'medium';
      const estimated = body.estimatedMinutes == null || body.estimatedMinutes === '' ? null : Number(body.estimatedMinutes);
      const resourceUrl = body.resourceUrl == null || body.resourceUrl === '' ? null : resourceUrlOk(body.resourceUrl) ? body.resourceUrl : undefined;
      if (title.length < 2 || (body.goalId && !idOk(body.goalId)) || (body.milestoneId && (!idOk(body.milestoneId) || !idOk(body.goalId))) || resourceUrl === undefined
        || (estimated !== null && (!Number.isInteger(estimated) || estimated < 1 || estimated > 720))) return json({ error: 'Check the task title, goal, resource and estimated time.' }, 400);
      const start = body.scheduledStart ? parseFocusInstant(body.scheduledStart) : null;
      const end = body.scheduledEnd ? parseFocusInstant(body.scheduledEnd) : null;
      if (Boolean(body.scheduledStart) !== Boolean(body.scheduledEnd) || (body.scheduledStart && (start === null || end === null || end <= start))) return json({ error: 'Choose a valid schedule time range.' }, 400);
      if (start !== null && end !== null) {
        const overlap = await db.from(T.tasks).select('id').eq('user_id', user.id).eq('status','open').not('scheduled_start_at','is',null)
          .lt('scheduled_start_at',new Date(end).toISOString()).gt('scheduled_end_at',new Date(start).toISOString()).limit(1);
        if (overlap.error) throw overlap.error;
        if (overlap.data?.length) return json({ error: 'That time overlaps another scheduled task.' }, 409);
      }
      const dueAt = body.dueAt ? parseFocusInstant(body.dueAt) : null;
      if (body.dueAt && dueAt === null) return json({ error: 'Choose a valid due date with a timezone.' }, 400);
      const { data, error } = await db.from(T.tasks).insert({ user_id: user.id, goal_id: idOk(body.goalId) ? body.goalId : null,
        milestone_id: idOk(body.milestoneId) ? body.milestoneId : null, title, description: clean(body.description, 2000),
        notes: clean(body.notes, 2000), subject, priority, status: 'open', due_at: dueAt !== null ? new Date(dueAt).toISOString() : null,
        scheduled_start_at: start !== null ? new Date(start).toISOString() : null, scheduled_end_at: end !== null ? new Date(end).toISOString() : null,
        estimated_minutes: estimated, resource_type: ['lesson','lab','assessment','classroom'].includes(String(body.resourceType)) ? body.resourceType : null,
        resource_id: clean(body.resourceId, 120) || null, resource_url: resourceUrl }).select('*').single();
      if (error) throw error;
      return json({ task: data }, 201);
    }

    if (operation === 'session') {
      const sessionType = ['focus','short_break','long_break','custom','stopwatch'].includes(String(body.sessionType)) ? body.sessionType : 'focus';
      const planned = Number(body.plannedSeconds ?? 1500);
      if (!Number.isInteger(planned) || planned < 0 || planned > 21600 || (sessionType !== 'stopwatch' && planned < 60)
        || (body.goalId && !idOk(body.goalId)) || (body.taskId && !idOk(body.taskId))) return json({ error: 'Choose a valid session duration and task or goal.' }, 400);
      const now = new Date().toISOString();
      const { data, error } = await db.from(T.sessions).insert({ user_id: user.id, goal_id: idOk(body.goalId) ? body.goalId : null,
        task_id: idOk(body.taskId) ? body.taskId : null, session_type: sessionType, status: 'active', planned_seconds: planned,
        elapsed_seconds: 0, running_since: now, note: clean(body.note, 1000) }).select('*').single();
      if (error?.code === '23505') return json({ error: 'A focus session is already in progress. Resume or end it first.' }, 409);
      if (error) throw error;
      return json({ session: data }, 201);
    }
    return json({ error: 'Unknown Focus operation.' }, 400);
  } catch (error) {
    console.error('focus.write_failed', error);
    return json({ error: 'Focus data could not be saved.' }, 503);
  }
}

export async function PATCH(request: NextRequest) {
  const parsed = await readBody(request);
  if (parsed.error) return parsed.error;
  const body = parsed.body!;
  try {
    const auth = await getIdentity();
    if (!auth) return json({ error: 'Sign in before changing Focus data.' }, 401);
    const { db, user } = auth, type = clean(body.type, 20);

    if (type === 'session') {
      if (!idOk(body.id) || !['pause','resume','finish','cancel','note'].includes(String(body.action))) return json({ error: 'Choose a valid session action.' }, 400);
      const { data: current, error: readError } = await db.from(T.sessions).select('*').eq('id',body.id).eq('user_id',user.id).maybeSingle();
      if (readError) throw readError;
      if (!current) return json({ error: 'Focus session not found.' }, 404);
      const action = String(body.action), now = Date.now(), iso = new Date(now).toISOString();
      if (action === 'note') {
        const { data, error } = await db.from(T.sessions).update({ note: clean(body.note,1000), updated_at: iso })
          .eq('id',current.id).eq('user_id',user.id).in('status',['active','paused']).select('*').maybeSingle();
        if (error) throw error;
        return data ? json({ session:data }) : json({ error:'This session has already ended.' },409);
      }
      if (action === 'pause') {
        if (current.status !== 'active' || !current.running_since) return json({ error:'This session is not running.' },409);
        const elapsed = Math.min(2_147_483_647,current.elapsed_seconds + Math.max(0,Math.floor((now-Date.parse(current.running_since))/1000)));
        const { data,error } = await db.from(T.sessions).update({ status:'paused',elapsed_seconds:elapsed,running_since:null,updated_at:iso })
          .eq('id',current.id).eq('user_id',user.id).eq('status','active').select('*').maybeSingle();
        if (error) throw error;
        return data ? json({session:data}) : json({error:'The session changed in another tab. Refresh and retry.'},409);
      }
      if (action === 'resume') {
        if (current.status !== 'paused') return json({error:'This session cannot be resumed.'},409);
        const {data,error}=await db.from(T.sessions).update({status:'active',running_since:iso,updated_at:iso})
          .eq('id',current.id).eq('user_id',user.id).eq('status','paused').select('*').maybeSingle();
        if (error) throw error;
        return data ? json({session:data}) : json({error:'The session changed in another tab. Refresh and retry.'},409);
      }
      if (!['active','paused'].includes(current.status)) return json({error:'This session has already ended.'},409);
      const elapsed = Math.min(2_147_483_647,current.elapsed_seconds + (current.status==='active' && current.running_since
        ? Math.max(0,Math.floor((now-Date.parse(current.running_since))/1000)) : 0));
      const status = action==='finish' ? 'completed' : 'cancelled';
      const {data,error}=await db.from(T.sessions).update({status,elapsed_seconds:elapsed,running_since:null,ended_at:iso,updated_at:iso,
        note:body.note===undefined?current.note:clean(body.note,1000)}).eq('id',current.id).eq('user_id',user.id)
        .in('status',['active','paused']).select('*').maybeSingle();
      if(error) throw error;
      return data ? json({session:data}) : json({error:'The session changed in another tab. Refresh and retry.'},409);
    }

    if (!idOk(body.id)) return json({error:'Choose a valid record.'},400);
    if (type === 'goal') {
      const { data: existing, error: existingError } = await db.from(T.goals).select('start_date,target_date').eq('id',body.id).eq('user_id',user.id).maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return json({error:'Goal not found.'},404);
      const update: Record<string,unknown> = {updated_at:new Date().toISOString()};
      if (body.title!==undefined) { const v=clean(body.title,120); if(v.length<3)return json({error:'Goal title must be at least 3 characters.'},400); update.title=v; }
      if (body.description!==undefined) update.description=clean(body.description,2000);
      if (body.subject!==undefined) { if(!subjects.includes(body.subject as typeof subjects[number]))return json({error:'Choose a valid subject.'},400); update.subject=body.subject; }
      if (body.priority!==undefined) { if(!priorities.includes(body.priority as typeof priorities[number]))return json({error:'Choose a valid priority.'},400); update.priority=body.priority; }
      if (body.goalType!==undefined) { if(!['daily','weekly','monthly','long_term','custom'].includes(String(body.goalType)))return json({error:'Choose a valid goal cadence.'},400); update.goal_type=body.goalType; }
      if (body.startDate!==undefined) { if(!dateOk(body.startDate))return json({error:'Choose a valid start date.'},400); update.start_date=body.startDate; }
      if (body.estimatedMinutes!==undefined) { const minutes=body.estimatedMinutes==null||body.estimatedMinutes===''?null:Number(body.estimatedMinutes); if(minutes!==null&&(!Number.isInteger(minutes)||minutes<1||minutes>100000))return json({error:'Choose a valid study estimate.'},400); update.estimated_minutes=minutes; }
      if (body.targetDate!==undefined) { if(body.targetDate && !dateOk(body.targetDate))return json({error:'Choose a valid deadline.'},400); update.target_date=body.targetDate||null; }
      const nextStart=String(update.start_date??existing.start_date), nextTarget=(update.target_date===undefined?existing.target_date:update.target_date) as string|null;
      if(nextTarget && nextTarget<nextStart)return json({error:'The deadline must be on or after the goal start date.'},400);
      if (body.status!==undefined) {
        if(!['active','paused','completed','archived'].includes(String(body.status)))return json({error:'Choose a valid goal status.'},400);
        update.status=body.status; update.completed_at=body.status==='completed'?new Date().toISOString():null;
      }
      const {data,error}=await db.from(T.goals).update(update).eq('id',body.id).eq('user_id',user.id).select('*').maybeSingle();
      if(error)throw error;
      return data?json({goal:data}):json({error:'Goal not found.'},404);
    }

    if (type === 'task') {
      const update: Record<string,unknown> = {updated_at:new Date().toISOString()};
      if(body.title!==undefined){const v=clean(body.title,180);if(v.length<2)return json({error:'Task title must be at least 2 characters.'},400);update.title=v;}
      if(body.description!==undefined)update.description=clean(body.description,2000);
      if(body.notes!==undefined)update.notes=clean(body.notes,2000);
      if(body.priority!==undefined){if(!priorities.includes(body.priority as typeof priorities[number]))return json({error:'Choose a valid priority.'},400);update.priority=body.priority;}
      if(body.subject!==undefined){if(!subjects.includes(body.subject as typeof subjects[number]))return json({error:'Choose a valid subject.'},400);update.subject=body.subject;}
      if(body.estimatedMinutes!==undefined){const minutes=body.estimatedMinutes==null||body.estimatedMinutes===''?null:Number(body.estimatedMinutes);if(minutes!==null&&(!Number.isInteger(minutes)||minutes<1||minutes>720))return json({error:'Choose a valid task estimate.'},400);update.estimated_minutes=minutes;}
      if(body.resourceUrl!==undefined){if(body.resourceUrl!==null&&body.resourceUrl!==''&&!resourceUrlOk(body.resourceUrl))return json({error:'Choose an internal Nerdlyy resource URL.'},400);update.resource_url=body.resourceUrl||null;}
      if(body.resourceType!==undefined){if(body.resourceType!==null&&body.resourceType!==''&&!['lesson','lab','assessment','classroom','other'].includes(String(body.resourceType)))return json({error:'Choose a valid resource type.'},400);update.resource_type=body.resourceType||null;}
      if(body.resourceId!==undefined)update.resource_id=clean(body.resourceId,120)||null;
      if(body.milestoneId!==undefined){if(body.milestoneId&&!idOk(body.milestoneId))return json({error:'Choose a valid milestone.'},400);update.milestone_id=body.milestoneId||null;}
      if(body.status!==undefined){if(!['open','completed'].includes(String(body.status)))return json({error:'Choose a valid task state.'},400);update.status=body.status;update.completed_at=body.status==='completed'?new Date().toISOString():null;}
      if(body.goalId!==undefined){if(body.goalId!==null&&body.goalId!==''&&!idOk(body.goalId))return json({error:'Choose a valid goal.'},400);update.goal_id=idOk(body.goalId)?body.goalId:null;if(!idOk(body.goalId))update.milestone_id=null;}
      if(body.dueAt!==undefined){const parsedDueAt=body.dueAt?parseFocusInstant(body.dueAt):null;if(body.dueAt&&parsedDueAt===null)return json({error:'Choose a valid due date with a timezone.'},400);update.due_at=parsedDueAt!==null?new Date(parsedDueAt).toISOString():null;}
      if(body.scheduledStart!==undefined||body.scheduledEnd!==undefined){
        const start=body.scheduledStart?parseFocusInstant(body.scheduledStart):null,end=body.scheduledEnd?parseFocusInstant(body.scheduledEnd):null;
        if(Boolean(body.scheduledStart)!==Boolean(body.scheduledEnd)||(body.scheduledStart&&(start===null||end===null||end<=start)))return json({error:'Choose a valid schedule range.'},400);
        if(start!==null&&end!==null){
          const conflict=await db.from(T.tasks).select('id').eq('user_id',user.id).eq('status','open').neq('id',body.id).not('scheduled_start_at','is',null)
            .lt('scheduled_start_at',new Date(end).toISOString()).gt('scheduled_end_at',new Date(start).toISOString()).limit(1);
          if(conflict.error)throw conflict.error;if(conflict.data?.length)return json({error:'That time overlaps another scheduled task.'},409);
        }
        update.scheduled_start_at=start!==null?new Date(start).toISOString():null;update.scheduled_end_at=end!==null?new Date(end).toISOString():null;
      }
      if(body.position!==undefined){if(!Number.isInteger(body.position)||Number(body.position)<0||Number(body.position)>10000)return json({error:'Invalid task order.'},400);update.position=body.position;}
      const {data,error}=await db.from(T.tasks).update(update).eq('id',body.id).eq('user_id',user.id).select('*').maybeSingle();
      if(error)throw error;
      return data?json({task:data}):json({error:'Task not found.'},404);
    }

    if(type==='milestone'){
      const update:Record<string,unknown>={updated_at:new Date().toISOString()};
      if(body.title!==undefined){const v=clean(body.title,180);if(v.length<2)return json({error:'Milestone title must be at least 2 characters.'},400);update.title=v;}
      if(body.completed!==undefined){if(typeof body.completed!=='boolean')return json({error:'Invalid milestone state.'},400);update.completed_at=body.completed?new Date().toISOString():null;}
      const {data,error}=await db.from(T.milestones).update(update).eq('id',body.id).eq('user_id',user.id).select('*').maybeSingle();
      if(error)throw error;
      return data?json({milestone:data}):json({error:'Milestone not found.'},404);
    }
    return json({error:'Unknown Focus record type.'},400);
  } catch(error) {
    console.error('focus.update_failed',error);
    return json({error:'Focus changes could not be saved.'},503);
  }
}

export async function DELETE(request: NextRequest) {
  const parsed=await readBody(request,2000);
  if(parsed.error)return parsed.error;
  const body=parsed.body!, type=clean(body.type,20);
  const table=type==='goal'?T.goals:type==='task'?T.tasks:type==='milestone'?T.milestones:null;
  if(!table||!idOk(body.id))return json({error:'Choose a valid record to delete.'},400);
  try {
    const auth=await getIdentity();
    if(!auth)return json({error:'Sign in before deleting Focus data.'},401);
    const {data,error}=await auth.db.from(table).delete().eq('id',body.id).eq('user_id',auth.user.id).select('id');
    if(error)throw error;
    return !data?.length?json({error:'Record not found.'},404):json({ok:true});
  } catch(error) {
    console.error('focus.delete_failed',error);
    return json({error:'That Focus record could not be deleted.'},503);
  }
}
