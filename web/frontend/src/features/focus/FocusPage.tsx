'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, BarChart3, CalendarDays, Check, CheckCircle2, Clock3, Coffee, Edit3, Flag, ListChecks, LoaderCircle, Pause, Play, Plus, Target, Timer, Trash2, X } from 'lucide-react';
import styles from './FocusPage.module.css';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { NerdlyyGlyph } from '../../components/ui/NerdlyyGlyph';

type Goal = { id:string; title:string; description:string; subject:string; goal_type:string; start_date:string; target_date:string|null; priority:string; status:'active'|'paused'|'completed'|'archived'; estimated_minutes:number|null; completed_at:string|null; created_at:string };
type Milestone = { id:string; goal_id:string; title:string; description:string; position:number; due_date:string|null; completed_at:string|null };
type Task = { id:string; goal_id:string|null; milestone_id:string|null; title:string; description:string; notes:string; subject:string; priority:string; status:'open'|'completed'; due_at:string|null; scheduled_start_at:string|null; scheduled_end_at:string|null; estimated_minutes:number|null; position:number; resource_type:string|null; resource_id:string|null; resource_url:string|null; completed_at:string|null };
type Session = { id:string; goal_id:string|null; task_id:string|null; session_type:string; status:'active'|'paused'|'completed'|'cancelled'; planned_seconds:number; elapsed_seconds:number; running_since:string|null; started_at:string; ended_at:string|null; note:string };
type Data = { goals:Goal[]; milestones:Milestone[]; tasks:Task[]; sessions:Session[]; activeSession:Session|null };
type PlanTask = { title:string; description:string; dueDate:string; estimatedMinutes:number; subject:string; resourceType?:string; resourceId?:string; resourceUrl?:string; milestoneIndex:number };
type Plan = { subject:string; summary:string; milestones:{title:string;description:string;dueDate:string}[]; tasks:PlanTask[]; workloadMinutes:number; aiGenerated:boolean };
const blank:Data={goals:[],milestones:[],tasks:[],sessions:[],activeSession:null};
const subjectNames:Record<string,string>={physics:'Physics',mathematics:'Mathematics',computer_science:'Computer Science',general:'General',custom:'Custom'};
const priorityNames:Record<string,string>={low:'Low',medium:'Medium',high:'High'};
const modes:Record<string,string>={focus:'Focus',short_break:'Short break',long_break:'Long break',custom:'Custom focus',stopwatch:'Stopwatch'};
const localDate=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const dateTimeLocal=(value:string)=>{const date=new Date(value);return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')+'T'+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');};
const dateLabel=(value:string|null|undefined)=>value?new Date(value.length===10?value+'T12:00:00':value).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'No deadline';
const timeLabel=(seconds:number)=>{const n=Math.max(0,Math.floor(seconds));return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map((v)=>String(v).padStart(2,'0')).join(':');};
const duration=(seconds:number)=>{const n=Math.floor(Math.max(0,seconds)/60);return n<60?n+'m':Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m';};
async function api<T=Record<string,unknown>>(method:string,body?:unknown):Promise<T>{
 const response=await fetch('/api/focus',{method,cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 const result=await response.json().catch(()=>({})) as Record<string,unknown>;
 if(!response.ok)throw new Error(typeof result.error==='string'?result.error:'Focus request failed.');
 return result as T;
}
async function plannerApi(body:unknown){const response=await fetch('/api/focus/plan',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(body)});const result=await response.json().catch(()=>({})) as Record<string,unknown>;if(!response.ok)throw new Error(typeof result.error==='string'?result.error:'Could not create a plan.');return result as {plan:Plan};}
const elapsed=(session:Session,now:number)=>{const saved=Number.isFinite(session.elapsed_seconds)?Math.max(0,session.elapsed_seconds):0;const started=session.status==='active'&&session.running_since?Date.parse(session.running_since):NaN;const live=Number.isFinite(started)?Math.max(0,Math.floor((now-started)/1000)):0;return saved+live;};
const progressOf=(goal:Goal,tasks:Task[],milestones:Milestone[])=>{const linked=tasks.filter((t)=>t.goal_id===goal.id);if(linked.length)return Math.round(linked.filter((t)=>t.status==='completed').length/linked.length*100);const steps=milestones.filter((m)=>m.goal_id===goal.id);return steps.length?Math.round(steps.filter((m)=>m.completed_at).length/steps.length*100):0;};
const dueTag=(value:string|null)=>{if(!value)return '';const date=new Date(value),today=new Date();date.setHours(0,0,0,0);today.setHours(0,0,0,0);return date.getTime()<today.getTime()?'Overdue':date.getTime()===today.getTime()?'Today':'Upcoming';};

type FocusTab = 'overview'|'goals'|'tasks'|'timer'|'schedule'|'insights';
type FocusPageProps = { initialTab?: FocusTab; initialGoal?: string };
export function FocusPage({initialTab='overview', initialGoal=''}: FocusPageProps){
 const [data,setData]=useState<Data>(blank),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[notice,setNotice]=useState('');
 const [tab,setTab]=useState<FocusTab>(initialTab);
 const [now,setNow]=useState(0),[goalModal,setGoalModal]=useState(false),[goalEdit,setGoalEdit]=useState<Goal|null>(null);
 const [taskModal,setTaskModal]=useState(false),[taskEdit,setTaskEdit]=useState<Task|null>(null);
 const [plannerOpen,setPlannerOpen]=useState(Boolean(initialGoal)),[plannerBusy,setPlannerBusy]=useState(false),[plannerGoal,setPlannerGoal]=useState(initialGoal),[plannerSubject,setPlannerSubject]=useState('general'),[plannerDays,setPlannerDays]=useState(7),[plan,setPlan]=useState<Plan|null>(null);
 const [form,setForm]=useState({title:'',description:'',subject:'general',goalType:'custom',startDate:localDate(),targetDate:'',priority:'medium',estimatedMinutes:''});
 const [taskForm,setTaskForm]=useState({title:'',description:'',notes:'',subject:'general',priority:'medium',goalId:'',dueAt:'',estimatedMinutes:'25',scheduledStart:'',scheduledEnd:'',resourceUrl:'',resourceType:''});
 const [filter,setFilter]=useState('all'),[priorityFilter,setPriorityFilter]=useState('all'),[subjectFilter,setSubjectFilter]=useState('all'),[goalFilter,setGoalFilter]=useState('all');
 const [scheduleDate,setScheduleDate]=useState(localDate()),[scheduleMode,setScheduleMode]=useState<'day'|'week'>('week');
 const [selectedTask,setSelectedTask]=useState(''),[selectedGoal,setSelectedGoal]=useState(''),[timerMode,setTimerMode]=useState('focus'),[customMinutes,setCustomMinutes]=useState(40),[sessionNote,setSessionNote]=useState<string|null>(null),[immersive,setImmersive]=useState(false);
 const [milestoneDraft,setMilestoneDraft]=useState<Record<string,string>>({});
 const goalDialogRef = useFocusTrap<HTMLFormElement>(goalModal);
 const taskDialogRef = useFocusTrap<HTMLFormElement>(taskModal);
 const plannerDialogRef = useFocusTrap<HTMLDivElement>(plannerOpen);

 const load=useCallback(async()=>{const result=await api<Data>('GET');setData({...blank,...result});},[]);
 useEffect(()=>{let alive=true;(async()=>{try{await load();}catch(e){if(alive)setError(e instanceof Error?e.message:'Could not load Focus.');}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[load]);
 useEffect(()=>{
  const tick=()=>setNow(Date.now());
  const initial=window.setTimeout(tick,0);
  const id=window.setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);window.addEventListener('focus',tick);
  return()=>{window.clearTimeout(initial);window.clearInterval(id);document.removeEventListener('visibilitychange',tick);window.removeEventListener('focus',tick);};
 },[]);
 useEffect(()=>{if(!goalModal&&!taskModal&&!plannerOpen)return;const before=document.body.style.overflow;document.body.style.overflow='hidden';const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy&&!plannerBusy){setGoalModal(false);setTaskModal(false);setPlannerOpen(false);}};window.addEventListener('keydown',key);return()=>{document.body.style.overflow=before;window.removeEventListener('keydown',key);};},[goalModal,taskModal,plannerOpen,busy,plannerBusy]);

 const activeGoals=data.goals.filter((g)=>g.status==='active'||g.status==='paused');
 const openTasks=data.tasks.filter((t)=>t.status==='open');
 const todayTasks=openTasks.filter((t)=>(t.due_at&&new Date(t.due_at).toLocaleDateString()===new Date().toLocaleDateString())||(t.scheduled_start_at&&new Date(t.scheduled_start_at).toLocaleDateString()===new Date().toLocaleDateString()));
 const overdueTasks=openTasks.filter((t)=>t.due_at&&dueTag(t.due_at)==='Overdue');
 const active=data.activeSession,activeElapsed=active?elapsed(active,now):0;
 const remaining=active?(active.session_type==='stopwatch'?activeElapsed:Math.max(0,active.planned_seconds-activeElapsed)):(timerMode==='focus'?1500:timerMode==='short_break'?300:timerMode==='long_break'?900:timerMode==='custom'?customMinutes*60:0);
 const timerProgress=active&&active.planned_seconds>0?Math.min(100,activeElapsed/active.planned_seconds*100):0;
 const focusToday=data.sessions.filter((s)=>['focus','custom','stopwatch'].includes(s.session_type)&&new Date(s.started_at).toLocaleDateString()===new Date(now).toLocaleDateString()).reduce((sum,s)=>sum+elapsed(s,now),0);
 const selectedTaskRecord=data.tasks.find((t)=>t.id===active?.task_id);
 const selectedGoalRecord=data.goals.find((g)=>g.id===(active?.goal_id||selectedTaskRecord?.goal_id));

 const showError=(e:unknown)=>setError(e instanceof Error?e.message:'Something went wrong.');
 const save=async(method:string,body:unknown)=>{setBusy(true);setError('');setNotice('');try{await api(method,body);await load();setNotice('Saved to your Focus workspace.');}catch(e){showError(e);throw e;}finally{setBusy(false);}};
 const sessionAction=async(action:string,note?:string)=>{if(!active)return;setBusy(true);setError('');try{const r=await api<{session:Session}>('PATCH',{type:'session',id:active.id,action,note});setData((d)=>({...d,activeSession:r.session,sessions:d.sessions.map((s)=>s.id===r.session.id?r.session:s)}));if(action==='finish'||action==='cancel'){setImmersive(false);setSessionNote(null);await load();setNotice(action==='finish'?'Focus session saved.':'Session cancelled.');}}catch(e){showError(e);await load().catch(()=>undefined);}finally{setBusy(false);}};
 const startTimer=async(mode=timerMode,task=selectedTask,goal=selectedGoal)=>{if(active){setError('Resume or end the current session first.');return;}const planned=mode==='focus'?1500:mode==='short_break'?300:mode==='long_break'?900:mode==='custom'?customMinutes*60:0;setBusy(true);try{const r=await api<{session:Session}>('POST',{operation:'session',sessionType:mode,plannedSeconds:planned,taskId:task||null,goalId:goal||null,note:sessionNote??''});setData((d)=>({...d,activeSession:r.session,sessions:[r.session,...d.sessions]}));setTab('timer');setNotice('Timer started.');}catch(e){showError(e);await load().catch(()=>undefined);}finally{setBusy(false);}};
 const startForTask=(task:Task)=>{if(task.status!=='open')return;setSelectedTask(task.id);setSelectedGoal(task.goal_id||'');setTimerMode('focus');setTab('timer');void startTimer('focus',task.id,task.goal_id||'');};
 const createGoal=()=>{setGoalEdit(null);setForm({title:'',description:'',subject:'general',goalType:'custom',startDate:localDate(),targetDate:'',priority:'medium',estimatedMinutes:''});setGoalModal(true);};
 const editGoal=(g:Goal)=>{setGoalEdit(g);setForm({title:g.title,description:g.description,subject:g.subject,goalType:g.goal_type,startDate:g.start_date,targetDate:g.target_date||'',priority:g.priority,estimatedMinutes:g.estimated_minutes?String(g.estimated_minutes):''});setGoalModal(true);};
 const submitGoal=async(e:FormEvent)=>{e.preventDefault();try{const values={title:form.title,description:form.description,subject:form.subject,goalType:form.goalType,startDate:form.startDate,targetDate:form.targetDate||null,priority:form.priority,estimatedMinutes:form.estimatedMinutes?Number(form.estimatedMinutes):null};await save(goalEdit?'PATCH':'POST',goalEdit?{type:'goal',id:goalEdit.id,...values}:{operation:'goal',...values});setGoalModal(false);}catch(error){showError(error);}};
 const newTask=(goalId='')=>{setTaskEdit(null);setTaskForm({title:'',description:'',notes:'',subject:'general',priority:'medium',goalId,dueAt:'',estimatedMinutes:'25',scheduledStart:'',scheduledEnd:'',resourceUrl:'',resourceType:''});setTaskModal(true);};
 const editTask=(t:Task)=>{setTaskEdit(t);setTaskForm({title:t.title,description:t.description,notes:t.notes,subject:t.subject,priority:t.priority,goalId:t.goal_id||'',dueAt:t.due_at?dateTimeLocal(t.due_at):'',estimatedMinutes:t.estimated_minutes?String(t.estimated_minutes):'',scheduledStart:t.scheduled_start_at?dateTimeLocal(t.scheduled_start_at):'',scheduledEnd:t.scheduled_end_at?dateTimeLocal(t.scheduled_end_at):'',resourceUrl:t.resource_url||'',resourceType:t.resource_type||''});setTaskModal(true);};
 const submitTask=async(e:FormEvent)=>{e.preventDefault();const values={title:taskForm.title,description:taskForm.description,notes:taskForm.notes,subject:taskForm.subject,priority:taskForm.priority,goalId:taskForm.goalId||null,dueAt:taskForm.dueAt?new Date(taskForm.dueAt).toISOString():null,estimatedMinutes:taskForm.estimatedMinutes?Number(taskForm.estimatedMinutes):null,scheduledStart:taskForm.scheduledStart?new Date(taskForm.scheduledStart).toISOString():null,scheduledEnd:taskForm.scheduledEnd?new Date(taskForm.scheduledEnd).toISOString():null,resourceUrl:taskForm.resourceUrl||null,resourceType:taskForm.resourceType||null};try{await save(taskEdit?'PATCH':'POST',taskEdit?{type:'task',id:taskEdit.id,...values}:{operation:'task',...values});setTaskModal(false);}catch(error){showError(error);}};
 const remove=async(type:string,id:string)=>{if(!window.confirm('Delete this '+type+'? This cannot be undone.'))return;try{await save('DELETE',{type,id});}catch(error){showError(error);}};
 const toggleTask=async(t:Task)=>{try{await save('PATCH',{type:'task',id:t.id,status:t.status==='completed'?'open':'completed'});}catch(error){showError(error);}};
 const toggleGoal=async(g:Goal,status:string)=>{if(status==='completed'&&!window.confirm('Mark this goal complete? This does not verify subject mastery.'))return;try{await save('PATCH',{type:'goal',id:g.id,status});}catch(error){showError(error);}};
 const toggleMilestone=async(m:Milestone)=>{try{await save('PATCH',{type:'milestone',id:m.id,completed:!m.completed_at});}catch(error){showError(error);}};
 const addMilestone=async(g:Goal)=>{const title=milestoneDraft[g.id]?.trim();if(!title)return;try{await save('POST',{operation:'milestone',goalId:g.id,title});setMilestoneDraft((v)=>({...v,[g.id]:''}));}catch(error){showError(error);}};

 const reorder=async(task:Task,step:-1|1)=>{const items=[...openTasks].sort((a,b)=>a.position-b.position);const index=items.findIndex((x)=>x.id===task.id),other=items[index+step];if(!other)return;setBusy(true);try{await api('PATCH',{type:'task',id:task.id,position:other.position});try{await api('PATCH',{type:'task',id:other.id,position:task.position});}catch(error){try{await api('PATCH',{type:'task',id:task.id,position:task.position});}catch{await load().catch(()=>undefined);}throw error;}await load();}catch(e){showError(e);}finally{setBusy(false);}};
 const generatePlan=async(e:FormEvent)=>{e.preventDefault();setPlannerBusy(true);setError('');try{const r=await plannerApi({title:plannerGoal,subject:plannerSubject==='general'?null:plannerSubject,days:plannerDays});setPlan(r.plan);}catch(e){showError(e);}finally{setPlannerBusy(false);}};
 const savePlan=async()=>{if(!plan)return;setBusy(true);setError('');try{await api('POST',{operation:'goal_with_plan',title:plannerGoal.slice(0,120),description:plan.summary,subject:plan.subject,goalType:plannerDays<=1?'daily':plannerDays<=7?'weekly':plannerDays<=31?'monthly':'long_term',startDate:localDate(),targetDate:plan.tasks.reduce((latest,t)=>t.dueDate>latest?t.dueDate:latest,localDate()),priority:'medium',estimatedMinutes:plan.workloadMinutes,milestones:plan.milestones,tasks:plan.tasks});await load();setPlannerOpen(false);setPlan(null);setTab('goals');setNotice('Your learning plan is saved.');}catch(e){showError(e);}finally{setBusy(false);}};
 const editPlanTask=(index:number,field:'title'|'estimatedMinutes',value:string|number)=>setPlan((p)=>p?({...p,tasks:p.tasks.map((t,i)=>i===index?{...t,[field]:value}:t)}):p);

 const filteredTasks=useMemo(()=>data.tasks.filter((task)=>{
  const done=task.status==='completed',due=task.due_at?localDate(new Date(task.due_at)):undefined,scheduled=task.scheduled_start_at?localDate(new Date(task.scheduled_start_at)):undefined;
  if(filter==='today'&&(done||!(due===localDate()||scheduled===localDate())))return false;
  if(filter==='upcoming'&&(done||!((due&&due>localDate())||(scheduled&&scheduled>localDate()))))return false;
  if(filter==='overdue'&&(done||!due||due>=localDate()))return false;
  if(filter==='completed'&&!done)return false;if(filter==='open'&&done)return false;
  if(priorityFilter!=='all'&&task.priority!==priorityFilter)return false;
  if(subjectFilter!=='all'&&task.subject!==subjectFilter)return false;
  if(goalFilter!=='all'&&task.goal_id!==goalFilter)return false;
  return true;
 }),[data.tasks,filter,priorityFilter,subjectFilter,goalFilter]);
 const range=useMemo(()=>{const d=new Date(scheduleDate+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));const start=localDate(d);d.setDate(d.getDate()+6);return{start,end:localDate(d)};},[scheduleDate]);
 const scheduled=useMemo(()=>data.tasks.filter((task)=>task.scheduled_start_at&&localDate(new Date(task.scheduled_start_at))>=(scheduleMode==='day'?scheduleDate:range.start)&&localDate(new Date(task.scheduled_start_at))<=(scheduleMode==='day'?scheduleDate:range.end)).sort((a,b)=>String(a.scheduled_start_at).localeCompare(String(b.scheduled_start_at))),[data.tasks,scheduleDate,scheduleMode,range]);
 const scheduleStart=scheduleMode==='day'?scheduleDate:range.start;
 const scheduleEnd=scheduleMode==='day'?scheduleDate:range.end;
 const scheduleDeadlines=[
  ...data.goals.filter((goal)=>goal.status==='active'&&goal.target_date).map((goal)=>({id:'goal-'+goal.id,title:goal.title,label:'Goal deadline',date:goal.target_date as string})),
  ...data.milestones.filter((milestone)=>!milestone.completed_at&&milestone.due_date).map((milestone)=>({id:'milestone-'+milestone.id,title:milestone.title,label:'Goal milestone',date:milestone.due_date as string})),
  ...data.tasks.filter((task)=>task.status==='open'&&task.due_at).map((task)=>({id:'task-'+task.id,title:task.title,label:'Task deadline',date:localDate(new Date(task.due_at as string))})),
 ].filter((item)=>item.date>=scheduleStart&&item.date<=scheduleEnd).sort((a,b)=>a.date.localeCompare(b.date));
 const doneCount=data.tasks.filter((task)=>task.status==='completed').length;
 const taskPercent=data.tasks.length?Math.round(doneCount/data.tasks.length*100):0;
 const completedSessions=data.sessions.filter((s)=>s.status==='completed'&&['focus','custom','stopwatch'].includes(s.session_type)).slice(0,12);
 const completedGoals=data.goals.filter((g)=>g.status==='completed');
 const weeklyFocus=data.sessions.filter((s)=>['focus','custom','stopwatch'].includes(s.session_type)&&Date.parse(s.started_at)>=now-7*86400000).reduce((sum,s)=>sum+elapsed(s,now),0);
 const weeklyStudyDays=new Set(data.sessions.filter((s)=>['focus','custom','stopwatch'].includes(s.session_type)&&Date.parse(s.started_at)>=now-7*86400000&&elapsed(s,now)>0).map((s)=>new Date(s.started_at).toLocaleDateString())).size;
 const subjectBreakdown=useMemo(()=>{const totals=new Map<string,number>();for(const s of data.sessions){if(!['focus','custom','stopwatch'].includes(s.session_type))continue;const task=data.tasks.find((t)=>t.id===s.task_id);const goal=data.goals.find((g)=>g.id===s.goal_id);const subject=task?.subject??goal?.subject??'general';totals.set(subject,(totals.get(subject)??0)+elapsed(s,now));}const total=[...totals.values()].reduce((a,b)=>a+b,0);return [...totals.entries()].map(([subject,seconds])=>({subject,seconds,percent:total?Math.round(seconds/total*100):0})).sort((a,b)=>b.seconds-a.seconds);},[data.sessions,data.tasks,data.goals,now]);

 if(loading)return <div className={styles.loading}><LoaderCircle className={styles.spin}/><span>Loading your Focus workspace…</span></div>;
 return <div className={immersive?styles.immersivePage:styles.page}>
  {!immersive&&<header className={styles.header}>
   <div className={styles.breadcrumb}>Workspace <span>/</span> <strong>Nerdlyy Focus</strong></div>
   <div className={styles.hero}><div><div className={styles.eyebrow}><Target size={15}/> YOUR LEARNING, WITH INTENTION</div><h1>Nerdlyy <span>Focus</span></h1><p>Turn the next thing you want to learn into a plan you can actually finish.</p></div><div className={styles.heroActions}><button className={styles.secondaryButton} onClick={()=>{setPlannerOpen(true);setPlan(null);}}><NerdlyyGlyph name="planner" size={16}/> Plan a goal</button><button className={styles.primaryButton} onClick={createGoal}><Plus size={16}/> New goal</button></div></div>
   <nav className={styles.tabs} aria-label="Focus sections">
    {(['overview','goals','tasks','timer','schedule','insights'] as const).map((item)=>{const Icon=item==='overview'?Activity:item==='goals'?Target:item==='tasks'?ListChecks:item==='timer'?Timer:item==='schedule'?CalendarDays:BarChart3;return <button key={item} className={tab===item?styles.tabActive:styles.tab} onClick={()=>setTab(item)} aria-current={tab===item?'page':undefined}><Icon size={15}/>{item[0].toUpperCase()+item.slice(1)}</button>;})}
   </nav>
  </header>}
  {error&&<div role="alert" className={styles.errorBanner}><span>{error}</span><button onClick={()=>setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
  {notice&&<div role="status" className={styles.noticeBanner}><CheckCircle2 size={16}/><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Dismiss message"><X size={16}/></button></div>}

  {tab==='overview'&&!immersive&&<main className={styles.content}>
   <section className={styles.statsGrid}>
    <Stat icon={<Clock3/>} label="Focus today" value={duration(focusToday)} detail="Time actually recorded"/>
    <Stat icon={<Target/>} label="Active goals" value={String(activeGoals.length)} detail="Plans in progress"/>
    <Stat icon={<ListChecks/>} label="Tasks today" value={String(todayTasks.length)} detail={todayTasks.filter((t)=>t.status==='completed').length+' completed'}/>
    <Stat icon={<CalendarDays/>} label="This week" value={duration(weeklyFocus)} detail="Saved focus minutes"/>
   </section>
   {overdueTasks.length>0&&<div className={styles.overdueNotice}><strong>{overdueTasks.length} overdue {overdueTasks.length===1?'task':'tasks'}</strong><span>Review the deadline or move the task to a realistic date.</span><button onClick={()=>{setFilter('overdue');setTab('tasks');}}>Review tasks <ArrowRight size={14}/></button></div>}
   <section className={styles.overviewGrid}>
    <div className={styles.primaryColumn}>
     <SectionTitle kicker="YOUR DIRECTION" title="Goals in motion" action="All goals" onAction={()=>setTab('goals')}/>
     {activeGoals.length?<div className={styles.goalList}>{activeGoals.slice(0,3).map((g)=><GoalCard key={g.id} goal={g} progress={progressOf(g,data.tasks,data.milestones)} tasks={data.tasks.filter((t)=>t.goal_id===g.id)} milestones={data.milestones.filter((m)=>m.goal_id===g.id)} onEdit={()=>editGoal(g)} onTask={()=>newTask(g.id)} onToggle={(status)=>toggleGoal(g,status)} onMilestone={toggleMilestone} onAddMilestone={()=>addMilestone(g)} draft={milestoneDraft[g.id]??''} onDraft={(value)=>setMilestoneDraft((old)=>({...old,[g.id]:value}))}/>)}</div>:<Empty icon={<Target/>} title="Start with a goal" copy="Choose something you want to learn. Focus will turn it into manageable steps." action="Create your first goal" onAction={createGoal}/>}
     <SectionTitle kicker="NEXT ACTIONS" title="Today's tasks" action="View tasks" onAction={()=>setTab('tasks')}/>
     {todayTasks.length?<div className={styles.taskList}>{todayTasks.slice(0,5).map((t)=><TaskRow key={t.id} task={t} goal={data.goals.find((g)=>g.id===t.goal_id)} onToggle={()=>toggleTask(t)} onFocus={()=>startForTask(t)} onEdit={()=>editTask(t)}/>)}</div>:<Empty icon={<CheckCircle2/>} title="A clear day starts here" copy="Add one small action to move a learning goal forward." action="Add a task" onAction={()=>newTask()}/>}
    </div>
    <aside className={styles.sideColumn}>
     <div className={styles.timerCard}><div className={styles.timerCardHead}><span><Timer size={16}/> FOCUS TIMER</span><span className={styles.liveDot}/></div><div className={styles.miniClock}>{timeLabel(remaining)}</div><p>{active?modes[active.session_type]+' session is '+active.status:'One focused block. One meaningful step.'}</p><button className={styles.timerAction} onClick={()=>{setTab('timer');if(active?.status==='paused')void sessionAction('resume');else if(!active)void startTimer('focus');}}>{active?.status==='active'?'Open timer':active?.status==='paused'?'Resume focus':'Start focusing'}<ArrowRight size={16}/></button></div>
     <div className={styles.sidePanel}><div className={styles.sideHeading}><CalendarDays size={16}/><h3>Coming up</h3></div>
      {data.goals.filter((g)=>g.status==='active'&&g.target_date).sort((a,b)=>String(a.target_date).localeCompare(String(b.target_date))).slice(0,3).map((g)=><div className={styles.upcomingRow} key={g.id}><span><strong>{g.title}</strong><small>Goal deadline</small></span><time>{dateLabel(g.target_date)}</time></div>)}
      {data.tasks.filter((t)=>t.status==='open'&&t.due_at&&t.due_at.slice(0,10)>=localDate()).sort((a,b)=>String(a.due_at).localeCompare(String(b.due_at))).slice(0,3).map((t)=><div className={styles.upcomingRow} key={t.id}><span><strong>{t.title}</strong><small>Task due</small></span><time>{dateLabel(t.due_at)}</time></div>)}
      {!data.goals.some((g)=>g.status==='active'&&g.target_date)&&!data.tasks.some((t)=>t.status==='open'&&t.due_at)&&<p className={styles.muted}>Your upcoming dates will appear here.</p>}
     </div>
     <div className={styles.quoteCard}><span>THE NERDLYY WAY</span><strong>Small sessions. Real understanding. Lasting progress.</strong><p>Focus time measures effort. Your lessons and assessments measure learning.</p></div>
    </aside>
   </section>
  </main>}

 {tab==='goals'&&!immersive&&<main className={styles.content}>
  <div className={styles.pageIntro}><div><span className={styles.sectionKicker}>THE BIG PICTURE</span><h2>Your goals</h2><p>Break meaningful outcomes into milestones and manageable actions.</p></div><div className={styles.heroActions}><button className={styles.secondaryButton} onClick={()=>{setPlannerOpen(true);setPlan(null);}}><NerdlyyGlyph name="planner" size={15}/> Smart planner</button><button className={styles.primaryButton} onClick={createGoal}><Plus size={15}/> Create goal</button></div></div>
  {data.goals.filter((g)=>g.status!=='archived').length?<div className={styles.goalList}>{data.goals.filter((g)=>g.status!=='archived').map((g)=><GoalCard key={g.id} goal={g} progress={progressOf(g,data.tasks,data.milestones)} tasks={data.tasks.filter((t)=>t.goal_id===g.id)} milestones={data.milestones.filter((m)=>m.goal_id===g.id)} onEdit={()=>editGoal(g)} onTask={()=>newTask(g.id)} onToggle={(status)=>toggleGoal(g,status)} onDelete={()=>remove('goal',g.id)} onMilestone={toggleMilestone} onAddMilestone={()=>addMilestone(g)} draft={milestoneDraft[g.id]??''} onDraft={(value)=>setMilestoneDraft((v)=>({...v,[g.id]:value}))}/>)}</div>:<Empty icon={<Target/>} title="No goals yet" copy="Start with an outcome that matters to you. Set a deadline, then break it into milestones and tasks." action="Create your first goal" onAction={createGoal}/>}
  {completedGoals.length>0&&<section className={styles.history}><h3><Flag size={17}/> Goal history</h3>{completedGoals.map((g)=><div className={styles.historyRow} key={g.id}><span><CheckCircle2 size={16}/>{g.title}</span><time>{dateLabel(g.completed_at)}</time><button onClick={()=>toggleGoal(g,'active')}>Reopen</button></div>)}</section>}
 </main>}

 {tab==='tasks'&&!immersive&&<main className={styles.content}>
  <div className={styles.pageIntro}><div><span className={styles.sectionKicker}>MAKE IT ACTIONABLE</span><h2>Tasks</h2><p>Keep the next step clear. Start a focus session from any task.</p></div><button className={styles.primaryButton} onClick={()=>newTask()}><Plus size={15}/> Add task</button></div>
  <div className={styles.filters}>
   <label>Status<select value={filter} onChange={(e)=>setFilter(e.target.value)}>{[['all','All tasks'],['today','Today'],['upcoming','Upcoming'],['overdue','Overdue'],['open','To do'],['completed','Completed']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label>Priority<select value={priorityFilter} onChange={(e)=>setPriorityFilter(e.target.value)}><option value="all">Any priority</option>{['high','medium','low'].map((v)=><option key={v} value={v}>{priorityNames[v]}</option>)}</select></label>
   <label>Subject<select value={subjectFilter} onChange={(e)=>setSubjectFilter(e.target.value)}><option value="all">All subjects</option>{Object.entries(subjectNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label>Goal<select value={goalFilter} onChange={(e)=>setGoalFilter(e.target.value)}><option value="all">All goals</option>{data.goals.map((g)=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
  </div>
  {filteredTasks.length?<div className={styles.taskList}>{filteredTasks.map((t,i)=><TaskRow key={t.id} task={t} goal={data.goals.find((g)=>g.id===t.goal_id)} onToggle={()=>toggleTask(t)} onFocus={()=>startForTask(t)} onEdit={()=>editTask(t)} onDelete={()=>remove('task',t.id)} onUp={()=>reorder(t,-1)} onDown={()=>reorder(t,1)} index={i} total={filteredTasks.length}/>)}</div>:<Empty icon={<ListChecks/>} title="No tasks in this view" copy={data.tasks.length?'Try another filter or create a task.':'Add your first task independently or link it to a learning goal.'} action="Create a task" onAction={()=>newTask()}/>}
 </main>}

 {tab==='timer'&&<main className={immersive?styles.immersiveContent:styles.content}>
  <div className={styles.timerWorkspace}>
   {!immersive&&<div className={styles.pageIntro}><div><span className={styles.sectionKicker}>DEEP WORK, WITHOUT THE NOISE</span><h2>Focus timer</h2><p>Accurate elapsed time, even while the tab is inactive.</p></div><button className={styles.textButton} onClick={()=>setImmersive(true)}><Timer size={15}/> Focus mode</button></div>}
   <section className={styles.timerPanel}>
   {!active?<div className={styles.timerSetup}>
    <div className={styles.modeSelector}>{(['focus','short_break','long_break','custom','stopwatch'] as const).map((m)=>{const Icon=m==='focus'?Target:m==='stopwatch'?Timer:Coffee;return <button type="button" key={m} className={timerMode===m?styles.modeActive:styles.modeButton} onClick={()=>setTimerMode(m)}><Icon size={15}/>{modes[m]}</button>;})}</div>
    {timerMode==='custom'&&<label className={styles.customDuration}>Custom minutes <input type="number" min="1" max="360" value={customMinutes} onChange={(e)=>setCustomMinutes(Math.max(1,Math.min(360,Number(e.target.value)||1)))}/></label>}
    <TimerFace seconds={remaining} progress={0} stopwatch={timerMode==='stopwatch'}/>
    <div className={styles.sessionContext}>
     <label>Focus on a task<select value={selectedTask} onChange={(e)=>{setSelectedTask(e.target.value);const task=data.tasks.find((t)=>t.id===e.target.value);if(task?.goal_id)setSelectedGoal(task.goal_id);}}><option value="">No task selected</option>{openTasks.map((t)=><option value={t.id} key={t.id}>{t.title}</option>)}</select></label>
     <label>Goal context<select value={selectedGoal} onChange={(e)=>setSelectedGoal(e.target.value)}><option value="">No goal selected</option>{activeGoals.map((g)=><option value={g.id} key={g.id}>{g.title}</option>)}</select></label>
    </div>
    <label className={styles.noteField}>Session note<input value={sessionNote??''} onChange={(e)=>setSessionNote(e.target.value)} maxLength={1000} placeholder="What do you want to get done?"/></label>
    <button className={styles.startButton} disabled={busy} onClick={()=>void startTimer()}><Play size={18} fill="currentColor"/> Start {modes[timerMode]?.toLowerCase()}</button>
    <p className={styles.timerFootnote}>A session is saved only when you explicitly finish or cancel it. Closing the browser never marks it complete.</p>
   </div>:<div className={styles.runningTimer}>
    <div className={styles.runningTop}><span className={styles.liveLabel}><span className={styles.liveDot}/>{active.status==='paused'?'PAUSED':'SESSION IN PROGRESS'}</span><button className={styles.textButton} onClick={()=>setImmersive((v)=>!v)}>{immersive?'Exit focus mode':'Minimise distractions'} <ArrowRight size={14}/></button></div>
    <div className={styles.runningTitle}><span>{modes[active.session_type]??'Focus session'}</span><h2>{selectedTaskRecord?.title||selectedGoalRecord?.title||'One focused study block'}</h2><p>{selectedGoalRecord?'Working towards '+selectedGoalRecord.title:'Give your attention to one meaningful step.'}</p></div>
    <TimerFace seconds={remaining} progress={timerProgress} stopwatch={active.session_type==='stopwatch'}/>
    {active.planned_seconds>0&&<p className={styles.timerProgressText}>{Math.round(timerProgress)}% of planned time · {Math.floor(activeElapsed/60)} min elapsed</p>}
    <label className={styles.noteField}>Session note<input value={sessionNote??active.note} onChange={(e)=>setSessionNote(e.target.value)} onBlur={()=>{const note=sessionNote??active.note;if(note!==active.note)void sessionAction('note',note);}} maxLength={1000} placeholder="Add a private session note"/></label>
    <div className={styles.timerControls}>
     {active.status==='active'?<button className={styles.startButton} disabled={busy} onClick={()=>void sessionAction('pause')}><Pause size={18}/> Pause</button>:<button className={styles.startButton} disabled={busy} onClick={()=>void sessionAction('resume')}><Play size={18}/> Resume</button>}
     <button className={styles.finishButton} disabled={busy} onClick={()=>{if(active.session_type==='short_break'||active.session_type==='long_break'){void sessionAction('finish',sessionNote??active.note);}else if(remaining===0||window.confirm('End this session now? The actual elapsed duration will be saved.'))void sessionAction('finish',sessionNote??active.note);}}><Check size={17}/>{remaining===0?'Finish session':'End session'}</button>
     {(active.session_type==='short_break'||active.session_type==='long_break')&&<button className={styles.textButton} disabled={busy} onClick={()=>void sessionAction('cancel')}>Skip break</button>}
     <button className={styles.textButton} disabled={busy} onClick={()=>{if(window.confirm('Cancel this session? It will not be counted as a completed session.'))void sessionAction('cancel',sessionNote??active.note);}}>Cancel session</button>
    </div>
    <p className={styles.timerFootnote}>Paused time is excluded. The server stores start, pause and resume timestamps.</p>
   </div>}
   </section>
  </div>
 </main>}

 {tab==='schedule'&&!immersive&&<main className={styles.content}>
  <div className={styles.pageIntro}><div><span className={styles.sectionKicker}>MAKE SPACE FOR LEARNING</span><h2>Study schedule</h2><p>Plan tasks into real time slots. Overlapping tasks are rejected.</p></div><button className={styles.primaryButton} onClick={()=>newTask()}><Plus size={15}/> Schedule task</button></div>
  <div className={styles.scheduleToolbar}><div className={styles.modeSelector}><button className={scheduleMode==='day'?styles.modeActive:styles.modeButton} onClick={()=>setScheduleMode('day')}>Day</button><button className={scheduleMode==='week'?styles.modeActive:styles.modeButton} onClick={()=>setScheduleMode('week')}>Week</button></div><input aria-label="Choose schedule date" type="date" value={scheduleDate} onChange={(e)=>setScheduleDate(e.target.value)}/><button className={styles.textButton} onClick={()=>setScheduleDate(localDate())}>Today</button></div>
  <div className={styles.scheduleSummary}><span><CalendarDays size={16}/>{scheduleMode==='day'?new Date(scheduleDate+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}):dateLabel(range.start)+' — '+dateLabel(range.end)}</span><span>{scheduled.length} scheduled tasks</span></div>
  {scheduled.length?<div className={styles.scheduleList}>{scheduled.map((t)=><div className={styles.scheduleRow} key={t.id}><div className={styles.scheduleTime}><strong>{new Date(t.scheduled_start_at!).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</strong><span>{t.scheduled_end_at?new Date(t.scheduled_end_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'—'}</span></div><div className={styles.scheduleDetails}><strong>{t.title}</strong><span>{subjectNames[t.subject]||'General'}{t.goal_id?' · '+(data.goals.find((g)=>g.id===t.goal_id)?.title??'Goal'):''}</span></div><button className={styles.smallAction} onClick={()=>editTask(t)} aria-label={'Edit '+t.title}><Edit3 size={15}/></button><button className={styles.smallAction} onClick={()=>startForTask(t)} aria-label={'Focus on '+t.title}><Play size={15}/></button></div>)}</div>:<Empty icon={<CalendarDays/>} title="No time blocked yet" copy="Schedule a task to give your learning a place in the week." action="Schedule a task" onAction={()=>newTask()}/>}
  <div className={styles.scheduleHint}><Clock3 size={16}/> Scheduled task slots act as planned study blocks. Use the play control to start a real focus session linked to that task.</div>
  <section className={styles.scheduleDeadlines}>
   <SectionTitle kicker="WHAT'S COMING UP" title="Deadlines & milestones"/>
   {scheduleDeadlines.length?<div className={styles.deadlineList}>{scheduleDeadlines.map((item)=><div className={styles.deadlineRow} key={item.id}><span>{item.label}</span><strong>{item.title}</strong><time>{dateLabel(item.date)}</time></div>)}</div>:<p className={styles.muted}>No goal deadlines, task due dates or unfinished milestones in this range.</p>}
  </section>
 </main>}

 {tab==='insights'&&!immersive&&<main className={styles.content}>
  <div className={styles.pageIntro}><div><span className={styles.sectionKicker}>YOUR WORK, REFLECTED</span><h2>Insights</h2><p>Only your saved tasks and focus sessions are counted. No sample statistics.</p></div></div>
  <section className={styles.insightStats}><Stat icon={<Clock3/>} label="Focus today" value={duration(focusToday)} detail="Active focus time"/><Stat icon={<Activity/>} label="Last 7 days" value={duration(weeklyFocus)} detail="Saved focus sessions"/><Stat icon={<CheckCircle2/>} label="Tasks completed" value={String(doneCount)} detail={taskPercent+'% of all tasks'}/><Stat icon={<Target/>} label="Goals completed" value={String(completedGoals.length)} detail={activeGoals.length+' currently active'}/><Stat icon={<CalendarDays/>} label="Study days" value={weeklyStudyDays+" / 7"} detail="Days with recorded study time"/></section>
  <section className={styles.insightsGrid}>
   <div className={styles.insightPanel}><SectionTitle kicker="LAST SEVEN DAYS" title="Daily focus time"/><div className={styles.weekBars}>{Array.from({length:7},(_,i)=>{const date=new Date();date.setHours(0,0,0,0);date.setDate(date.getDate()-(6-i));const key=localDate(date);const seconds=data.sessions.filter((s)=>['focus','custom','stopwatch'].includes(s.session_type)&&new Date(s.started_at).toLocaleDateString()===date.toLocaleDateString()).reduce((sum,s)=>sum+elapsed(s,now),0);const max=Math.max(60,...data.sessions.filter((s)=>['focus','custom','stopwatch'].includes(s.session_type)).map((s)=>elapsed(s,now)));return <div className={styles.dayBar} key={key}><div className={styles.barTrack}><span style={{height:Math.max(2,seconds/max*100)+'%'}}/></div><strong>{seconds?Math.round(seconds/60)+'m':'—'}</strong><small>{date.toLocaleDateString(undefined,{weekday:'short'}).slice(0,2)}</small></div>;})}</div></div>
   <div className={styles.insightPanel}><SectionTitle kicker="BY SUBJECT" title="Study time mix"/>{subjectBreakdown.length?<div className={styles.subjectBars}>{subjectBreakdown.map((row)=><div className={styles.subjectBar} key={row.subject}><div><strong>{subjectNames[row.subject]||row.subject}</strong><small>{duration(row.seconds)}</small></div><div className={styles.progressTrack}><span style={{width:row.percent+'%'}}/></div></div>)}</div>:<p className={styles.muted}>Link focus sessions to a goal or task to see subject distribution.</p>}</div>
  </section>
  <section className={styles.insightPanel}><SectionTitle kicker="RECENT WORK" title="Focus session history"/>{completedSessions.length?<div className={styles.sessionHistory}>{completedSessions.map((s)=><div className={styles.sessionHistoryRow} key={s.id}><span className={styles.historyIcon}><Timer size={16}/></span><span><strong>{modes[s.session_type]||'Study session'}</strong><small>{s.task_id?data.tasks.find((t)=>t.id===s.task_id)?.title??'Task removed':s.goal_id?data.goals.find((g)=>g.id===s.goal_id)?.title??'Goal removed':'Independent session'}</small></span><b>{duration(s.elapsed_seconds)}</b><time>{dateLabel(s.started_at)}</time></div>)}</div>:<Empty icon={<Clock3/>} title="No completed sessions yet" copy="Start a timer and finish a session to build your personal study history."/>}</section>
  <div className={styles.insightFootnote}>Focus time reflects elapsed effort, not topic mastery. Assessment and curriculum progress remain in Nerdlyy's learning records.</div>
 </main>}

 {immersive&&active&&<div className={styles.immersiveOverlay}><button className={styles.exitImmersive} onClick={()=>setImmersive(false)}><X size={18}/> Exit focus mode</button><div className={styles.immersiveCenter}><span className={styles.liveLabel}><span className={styles.liveDot}/>{active.status==='paused'?'PAUSED':'FOCUSING'}</span><p>{selectedTaskRecord?.title||selectedGoalRecord?.title||'One thing at a time'}</p><div className={styles.immersiveClock}>{timeLabel(remaining)}</div><div className={styles.immersiveProgress}><span style={{width:timerProgress+'%'}}/></div><div className={styles.timerControls}>{active.status==='active'?<button className={styles.startButton} onClick={()=>void sessionAction('pause')}><Pause size={18}/> Pause</button>:<button className={styles.startButton} onClick={()=>void sessionAction('resume')}><Play size={18}/> Resume</button>}<button className={styles.finishButton} onClick={()=>{if(remaining===0||window.confirm('End this session now?'))void sessionAction('finish',sessionNote??active.note);}}><Check size={17}/> Finish session</button></div></div></div>}

 {goalModal&&<div className={styles.modalBackdrop} role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget&&!busy)setGoalModal(false);}}><form ref={goalDialogRef} className={styles.modal} role="dialog" aria-modal="true" aria-label={goalEdit ? 'Edit goal' : 'Create a goal'} onSubmit={submitGoal}>
  <div className={styles.modalHead}><div><span className={styles.sectionKicker}>{goalEdit?'REFINE YOUR DIRECTION':'START WITH AN OUTCOME'}</span><h2>{goalEdit?'Edit goal':'Create a goal'}</h2></div><button type="button" className={styles.closeButton} onClick={()=>setGoalModal(false)} aria-label="Close"><X/></button></div>
  <label className={styles.field}>Goal title<input required minLength={3} maxLength={120} value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} placeholder="e.g. Master Projectile Motion"/></label>
  <label className={styles.field}>What does success look like?<textarea rows={3} maxLength={2000} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} placeholder="Describe what you want to understand or accomplish."/></label>
  <div className={styles.formGrid}>
   <label className={styles.field}>Subject<select value={form.subject} onChange={(e)=>setForm({...form,subject:e.target.value})}>{Object.entries(subjectNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className={styles.field}>Cadence<select value={form.goalType} onChange={(e)=>setForm({...form,goalType:e.target.value})}>{[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly'],['long_term','Long term'],['custom','Custom']].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
   <label className={styles.field}>Priority<select value={form.priority} onChange={(e)=>setForm({...form,priority:e.target.value})}>{['high','medium','low'].map((v)=><option key={v} value={v}>{priorityNames[v]}</option>)}</select></label>
   <label className={styles.field}>Start date<input type="date" required value={form.startDate} onChange={(e)=>setForm({...form,startDate:e.target.value})}/></label>
   <label className={styles.field}>Target deadline<input type="date" min={form.startDate} value={form.targetDate} onChange={(e)=>setForm({...form,targetDate:e.target.value})}/></label>
   <label className={styles.field}>Estimated study minutes<input type="number" min="1" max="100000" value={form.estimatedMinutes} onChange={(e)=>setForm({...form,estimatedMinutes:e.target.value})} placeholder="Optional"/></label>
  </div>
  <div className={styles.modalActions}><button type="button" className={styles.secondaryButton} onClick={()=>{setPlannerOpen(true);setPlannerGoal(form.title);setPlannerSubject(form.subject);setGoalModal(false);}}><NerdlyyGlyph name="planner" size={15}/> Build a smart plan</button><button className={styles.primaryButton} disabled={busy}>{busy?<LoaderCircle className={styles.spin}/>:<Check size={16}/>} {goalEdit?'Save goal':'Create goal'}</button></div>
 </form></div>}

 {taskModal&&<div className={styles.modalBackdrop} role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget&&!busy)setTaskModal(false);}}><form ref={taskDialogRef} className={styles.modal} role="dialog" aria-modal="true" aria-label={taskEdit ? 'Edit task' : 'Create a task'} onSubmit={submitTask}>
  <div className={styles.modalHead}><div><span className={styles.sectionKicker}>THE NEXT STEP</span><h2>{taskEdit?'Edit task':'Create a task'}</h2></div><button type="button" className={styles.closeButton} onClick={()=>setTaskModal(false)} aria-label="Close"><X/></button></div>
  <label className={styles.field}>Task title<input required minLength={2} maxLength={180} value={taskForm.title} onChange={(e)=>setTaskForm({...taskForm,title:e.target.value})} placeholder="e.g. Work through the example problems"/></label>
  <label className={styles.field}>Description<textarea rows={2} maxLength={2000} value={taskForm.description} onChange={(e)=>setTaskForm({...taskForm,description:e.target.value})} placeholder="Optional details"/></label>
  <div className={styles.formGrid}>
   <label className={styles.field}>Subject<select value={taskForm.subject} onChange={(e)=>setTaskForm({...taskForm,subject:e.target.value})}>{Object.entries(subjectNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className={styles.field}>Priority<select value={taskForm.priority} onChange={(e)=>setTaskForm({...taskForm,priority:e.target.value})}>{['high','medium','low'].map((v)=><option key={v} value={v}>{priorityNames[v]}</option>)}</select></label>
   <label className={styles.field}>Parent goal<select value={taskForm.goalId} onChange={(e)=>setTaskForm({...taskForm,goalId:e.target.value})}><option value="">Independent task</option>{activeGoals.map((g)=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
   <label className={styles.field}>Due date and time<input type="datetime-local" value={taskForm.dueAt} onChange={(e)=>setTaskForm({...taskForm,dueAt:e.target.value})}/></label>
   <label className={styles.field}>Estimated minutes<input type="number" min="1" max="720" value={taskForm.estimatedMinutes} onChange={(e)=>setTaskForm({...taskForm,estimatedMinutes:e.target.value})}/></label>
   <label className={styles.field}>Resource type<select value={taskForm.resourceType} onChange={(e)=>setTaskForm({...taskForm,resourceType:e.target.value})}><option value="">No linked resource</option>{['lesson','lab','assessment','classroom'].map((v)=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>
  </div>
  <label className={styles.field}>Nerdlyy resource URL<input type="text" value={taskForm.resourceUrl} onChange={(e)=>setTaskForm({...taskForm,resourceUrl:e.target.value})} placeholder="/physics/lessons/projectile-motion"/></label>
  <div className={styles.formGrid}><label className={styles.field}>Schedule start<input type="datetime-local" value={taskForm.scheduledStart} onChange={(e)=>setTaskForm({...taskForm,scheduledStart:e.target.value})}/></label><label className={styles.field}>Schedule end<input type="datetime-local" value={taskForm.scheduledEnd} onChange={(e)=>setTaskForm({...taskForm,scheduledEnd:e.target.value})}/></label></div>
  <label className={styles.field}>Personal notes<textarea rows={2} maxLength={2000} value={taskForm.notes} onChange={(e)=>setTaskForm({...taskForm,notes:e.target.value})} placeholder="Private notes for yourself"/></label>
  <div className={styles.modalActions}><span className={styles.muted}>Scheduled time cannot overlap another task.</span><button className={styles.primaryButton} disabled={busy}>{busy?<LoaderCircle className={styles.spin}/>:<Check size={16}/>} {taskEdit?'Save task':'Add task'}</button></div>
 </form></div>}

 {plannerOpen&&<div className={styles.modalBackdrop} role="presentation"><div ref={plannerDialogRef} className={styles.modalWide} role="dialog" aria-modal="true" aria-label="Smart goal planner">
  <div className={styles.modalHead}><div><span className={styles.sectionKicker}><NerdlyyGlyph name="planner" size={13}/> SMART GOAL PLANNER</span><h2>Turn an ambition into a plan</h2><p>Suggestions use Nerdlyy's actual curriculum. Review every step before saving.</p></div><button type="button" className={styles.closeButton} onClick={()=>{setPlannerOpen(false);setPlan(null);}} aria-label="Close planner"><X/></button></div>
  {!plan?<form className={styles.plannerForm} onSubmit={generatePlan}>
   <label className={styles.field}>What do you want to achieve?<textarea required minLength={8} maxLength={240} rows={3} value={plannerGoal} onChange={(e)=>setPlannerGoal(e.target.value)} placeholder="e.g. Master Complex Numbers in one week"/></label>
   <div className={styles.formGrid}><label className={styles.field}>Subject<select value={plannerSubject} onChange={(e)=>setPlannerSubject(e.target.value)}><option value="general">Choose from goal</option>{Object.entries(subjectNames).filter(([key])=>key!=='general'&&key!=='custom').map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className={styles.field}>Days to complete<input type="number" min="1" max="90" value={plannerDays} onChange={(e)=>setPlannerDays(Math.max(1,Math.min(90,Number(e.target.value)||1)))}/></label></div>
   <button className={styles.primaryButton} disabled={plannerBusy||plannerGoal.trim().length<8}>{plannerBusy?<LoaderCircle className={styles.spin}/>:<NerdlyyGlyph name="planner" size={16}/>} {plannerBusy?'Building your plan…':'Generate study plan'}</button>
   <p className={styles.muted}>AI suggestions are optional. If the model is unavailable, a deterministic curriculum-based plan is used.</p>
  </form>:<div className={styles.planPreview}>
   <div className={styles.planMeta}><span className={styles.aiTag}><NerdlyyGlyph name="planner" size={13}/>{plan.aiGenerated?'AI-assisted plan':'Curriculum-based plan'}</span><span>{plan.tasks.length} tasks · {plan.milestones.length} milestones · {(plan.workloadMinutes/60).toFixed(1)} study hours</span></div>
   <p>{plan.summary}</p>
   <div className={styles.planSteps}><h3>Milestones</h3>{plan.milestones.map((m,i)=><div className={styles.planMilestone} key={i}><span>{i+1}</span><div><strong>{m.title}</strong><small>{m.description}</small></div><time>{dateLabel(m.dueDate)}</time></div>)}</div>
   <div className={styles.planSteps}><h3>Daily actions — edit before saving</h3>{plan.tasks.map((t,i)=><div className={styles.planTask} key={i}><div className={styles.planTaskMain}><input aria-label={'Task '+(i+1)+' title'} value={t.title} onChange={(e)=>editPlanTask(i,'title',e.target.value)}/><small>{t.resourceUrl?<Link href={t.resourceUrl}>{t.resourceType==='lab'?'Open lab':'Open lesson'} <ArrowRight size={12}/></Link>:'Custom study action'} · {dateLabel(t.dueDate)}</small></div><label><span>Min</span><input type="number" min="10" max="120" value={t.estimatedMinutes} onChange={(e)=>editPlanTask(i,'estimatedMinutes',Number(e.target.value))}/></label></div>)}</div>
   <div className={styles.modalActions}><button className={styles.secondaryButton} onClick={()=>setPlan(null)}>Change request</button><button className={styles.primaryButton} disabled={busy||plan.tasks.some((t)=>t.title.trim().length<2)} onClick={()=>void savePlan()}>{busy?<LoaderCircle className={styles.spin}/>:<Check size={16}/>} Save goal and plan</button></div>
  </div>}
 </div></div>}
 </div>;
}

function Stat({icon,label,value,detail}:{icon:ReactNode;label:string;value:string;detail:string}){return <div className={styles.statCard}><span className={styles.statIcon}>{icon}</span><div><small>{label}</small><strong>{value}</strong><span>{detail}</span></div></div>;}
function SectionTitle({kicker,title,action,onAction}:{kicker:string;title:string;action?:string;onAction?:()=>void}){return <div className={styles.sectionHeading}><div><span className={styles.sectionKicker}>{kicker}</span><h2>{title}</h2></div>{action&&onAction&&<button className={styles.textButton} onClick={onAction}>{action}<ArrowRight size={14}/></button>}</div>;}
function Empty({icon,title,copy,action,onAction}:{icon:ReactNode;title:string;copy:string;action?:string;onAction?:()=>void}){return <div className={styles.empty}><span className={styles.emptyIcon}>{icon}</span><strong>{title}</strong><p>{copy}</p>{action&&onAction&&<button className={styles.textButton} onClick={onAction}>{action}<ArrowRight size={14}/></button>}</div>;}
function TimerFace({seconds,progress,stopwatch}:{seconds:number;progress:number;stopwatch:boolean}){const dash=2*Math.PI*112;return <div className={styles.timerFace}><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="112" className={styles.timerTrack}/><circle cx="125" cy="125" r="112" className={styles.timerRing} style={{strokeDasharray:dash,strokeDashoffset:stopwatch?0:dash*(1-progress/100)}}/></svg><div><strong>{timeLabel(seconds)}</strong><span>{stopwatch?'ELAPSED TIME':'TIME REMAINING'}</span></div></div>;}

function GoalCard({goal,progress,tasks,milestones,onEdit,onTask,onToggle,onDelete,onMilestone,onAddMilestone,draft,onDraft}:{goal:Goal;progress:number;tasks:Task[];milestones:Milestone[];onEdit:()=>void;onTask:()=>void;onToggle:(status:string)=>void;onDelete?:()=>void;onMilestone:(milestone:Milestone)=>void;onAddMilestone:()=>void;draft:string;onDraft:(value:string)=>void}){
 return <article className={styles.goalCard}>
  <div className={styles.goalTop}><span className={styles.goalSubject}>{subjectNames[goal.subject]||'Goal'} · {goal.goal_type.replace('_',' ')}</span><span className={goal.status==='paused'?styles.pausedPill:goal.status==='completed'?styles.completePill:styles.activePill}>{goal.status}</span></div>
  <div className={styles.goalTitleRow}><div><h3>{goal.title}</h3>{goal.description&&<p>{goal.description}</p>}</div><button className={styles.smallAction} onClick={onEdit} aria-label="Edit goal"><Edit3 size={16}/></button></div>
  <div className={styles.goalProgress}><div><strong>{progress}%</strong><span>{tasks.filter((t)=>t.status==='completed').length} of {tasks.length} tasks done</span></div><div className={styles.progressTrack}><span style={{width:progress+'%'}}/></div></div>
  <div className={styles.goalMeta}><span><CalendarDays size={14}/>{goal.target_date?dateLabel(goal.target_date)+' deadline':'No deadline'}</span><span><Flag size={14}/>{priorityNames[goal.priority]} priority</span>{goal.estimated_minutes&&<span><Clock3 size={14}/>{duration(goal.estimated_minutes*60)} planned</span>}</div>
  {milestones.length>0&&<div className={styles.milestones}><strong>Milestones</strong>{milestones.map((m)=><label className={styles.milestone} key={m.id}><input type="checkbox" checked={Boolean(m.completed_at)} onChange={()=>onMilestone(m)}/><span className={m.completed_at?styles.milestoneDone:''}>{m.title}</span>{m.due_date&&<time>{dateLabel(m.due_date)}</time>}</label>)}</div>}
  {goal.status!=='completed'&&<div className={styles.addMilestone}><input maxLength={180} value={draft} onChange={(e)=>onDraft(e.target.value)} placeholder="Add a milestone…"/><button onClick={onAddMilestone} disabled={draft.trim().length<2} aria-label="Add milestone"><Plus size={15}/></button></div>}
  <div className={styles.goalActions}><button className={styles.taskAction} onClick={onTask}><Plus size={14}/> Add task</button>{goal.status==='active'?<button className={styles.taskAction} onClick={()=>onToggle('paused')}><Pause size={14}/> Pause</button>:goal.status==='paused'?<button className={styles.taskAction} onClick={()=>onToggle('active')}><Play size={14}/> Resume</button>:null}{goal.status!=='completed'?<button className={styles.taskAction} onClick={()=>onToggle('completed')}><CheckCircle2 size={14}/> Complete goal</button>:null}{goal.status==='completed'&&<button className={styles.taskAction} onClick={()=>onToggle('active')}>Reopen</button>}{onDelete&&<button className={styles.iconDanger} onClick={onDelete} aria-label="Delete goal"><Trash2 size={15}/></button>}</div>
 </article>;
}
function TaskRow({task,goal,onToggle,onFocus,onEdit,onDelete,onUp,onDown,index=0,total=1}:{task:Task;goal?:Goal;onToggle:()=>void;onFocus:()=>void;onEdit:()=>void;onDelete?:()=>void;onUp?:()=>void;onDown?:()=>void;index?:number;total?:number}){
 const due=dueTag(task.due_at);
 return <div className={task.status==='completed'?styles.taskRowDone:styles.taskRow}>
  <button className={task.status==='completed'?styles.taskCheckDone:styles.taskCheck} onClick={onToggle} aria-label={task.status==='completed'?'Mark incomplete':'Mark complete'}>{task.status==='completed'?<Check size={15}/>:null}</button>
  <div className={styles.taskCopy}><strong>{task.title}</strong><span>{subjectNames[task.subject]||'General'}{goal?' · '+goal.title:''}{task.estimated_minutes?' · '+task.estimated_minutes+' min':''}</span>{task.description&&<small>{task.description}</small>}{task.resource_url&&<Link href={task.resource_url} className={styles.resourceLink}>Open learning resource <ArrowRight size={12}/></Link>}</div>
  <span className={task.priority==='high'?styles.priorityHigh:styles.priority}>{priorityNames[task.priority]}</span>{due&&<span className={due==='Overdue'?styles.overdueTag:styles.dueTag}>{due}</span>}
  <div className={styles.taskActions}><button className={styles.taskPlay} onClick={onFocus} disabled={task.status==='completed'} aria-label="Start focus session"><Play size={14}/></button><button className={styles.smallAction} onClick={onEdit} aria-label="Edit task"><Edit3 size={14}/></button>{onUp&&<button className={styles.smallAction} disabled={index===0} onClick={onUp} aria-label="Move task up"><ArrowRight size={13} className={styles.rotateUp}/></button>}{onDown&&<button className={styles.smallAction} disabled={index===total-1} onClick={onDown} aria-label="Move task down"><ArrowRight size={13} className={styles.rotateDown}/></button>}{onDelete&&<button className={styles.iconDanger} onClick={onDelete} aria-label="Delete task"><Trash2 size={14}/></button>}</div>
 </div>;
}
