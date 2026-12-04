'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock3, ListChecks, Target, Timer } from 'lucide-react';
import styles from './FocusDashboardCard.module.css';

type Summary = {
  goals: { id:string; title:string; subject:string; goal_type:string; target_date:string|null; status:string }[];
  tasks: { id:string; title:string; subject:string; due_at:string|null; goal_id:string|null; status:string; completed_at:string|null }[];
  sessions: { id:string; session_type:string; started_at:string; elapsed_seconds:number; running_since:string|null; status:string }[];
  milestones: { id:string; goal_id:string; completed_at:string|null }[];
  activeSession?: { id:string; status:string } | null;
};
const dateKey=(timestamp:number)=>new Date(timestamp).toLocaleDateString();
const duration=(seconds:number)=>{const minutes=Math.floor(Math.max(0,seconds)/60);return minutes<60?minutes+'m':Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m';};

export function FocusDashboardCard(){
  const [data,setData]=useState<Summary|null>(null);
  const [now,setNow]=useState(0);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    const tick=()=>setNow(Date.now());
    const initial=window.setTimeout(tick,0);
    const interval=window.setInterval(tick,1000);
    window.addEventListener('focus',tick);
    document.addEventListener('visibilitychange',tick);
    return()=>{window.clearTimeout(initial);window.clearInterval(interval);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick);};
  },[]);
  useEffect(()=>{
    let alive=true;
    void fetch('/api/focus/summary',{cache:'no-store'}).then(async(response)=>{
      if(!response.ok)throw new Error('unavailable');
      return await response.json() as Summary;
    }).then((result)=>{if(alive)setData(result);}).catch(()=>{if(alive)setUnavailable(true);});
    return()=>{alive=false;};
  },[]);
  const focusToday=data?.sessions.filter((session)=>new Date(session.started_at).toLocaleDateString()===dateKey(now)).reduce((sum,session)=>sum+session.elapsed_seconds+(session.status==='active'&&session.running_since?Math.max(0,Math.floor((now-Date.parse(session.running_since))/1000)):0),0)??0;
  const activeGoal=data?.goals[0];
  const tasks=data?.tasks.filter((task)=>task.status==='open'&&(!task.due_at||new Date(task.due_at).getTime()>now)).slice(0,3)??[];
  const activeGoalTasks=data?.tasks.filter((task)=>task.goal_id===activeGoal?.id)??[];
  const activeGoalMilestones=data?.milestones.filter((milestone)=>milestone.goal_id===activeGoal?.id)??[];
  const goalProgress=activeGoalTasks.length
    ?Math.round(activeGoalTasks.filter((task)=>task.status==='completed').length/activeGoalTasks.length*100)
    :activeGoalMilestones.length?Math.round(activeGoalMilestones.filter((milestone)=>milestone.completed_at).length/activeGoalMilestones.length*100):0;
  const nextAction=data?.activeSession?(data.activeSession.status==='paused'?'Open paused session':'Open running session'):'Open the focus timer';
  return <section className={styles.card} aria-label="Nerdlyy Focus summary">
    <div className={styles.heading}><div><span className={styles.kicker}><Target size={14}/> PLAN · FOCUS · ACHIEVE</span><h2>Nerdlyy Focus</h2><p>Make space for the learning that matters.</p></div><Link href="/focus" className={styles.openLink}>Open Focus <ArrowRight size={14}/></Link></div>
    {unavailable?<div className={styles.unavailable}><p>Your Focus summary is unavailable right now. Your dashboard and learning progress are unaffected.</p><Link href="/focus">Open Focus setup <ArrowRight size={13}/></Link></div>
      :!data?<div className={styles.loading}>Loading your Focus summary…</div>
      :<div className={styles.body}>
        <div className={styles.metrics}><div><Clock3 size={15}/><strong>{duration(focusToday)}</strong><small>Focus today</small></div><div><ListChecks size={15}/><strong>{tasks.length}</strong><small>Upcoming tasks</small></div></div>
        <div className={styles.columns}>
          <div className={styles.direction}><span className={styles.label}>{activeGoal?.goal_type === "weekly" ? "WEEKLY GOAL" : "ACTIVE GOAL"}</span>{activeGoal?<><strong>{activeGoal.title}</strong><small>{goalProgress}% complete{activeGoalTasks.length?' · '+activeGoalTasks.filter((task)=>task.status==='completed').length+' of '+activeGoalTasks.length+' tasks':''}{activeGoal.target_date?' · Due '+new Date(activeGoal.target_date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}):''}</small><div className={styles.goalTrack} aria-label={'Goal progress '+goalProgress+' percent'}><span style={{width:goalProgress+'%'}}/></div></>:<span className={styles.empty}>No active goal yet.</span>}</div>
          <div className={styles.nextTasks}><span className={styles.label}>NEXT STEPS</span>{tasks.length?tasks.map((task)=><div key={task.id}><CheckCircle2 size={13}/><span>{task.title}</span></div>):<span className={styles.empty}>No open tasks.</span>}</div>
        </div>
        <div className={styles.footer}><span><Timer size={14}/>{data.activeSession?'A focus session is '+data.activeSession.status:'Ready for a focused block'}</span><Link href="/focus?tab=timer">{nextAction} <ArrowRight size={14}/></Link></div>
      </div>}
  </section>;
}
