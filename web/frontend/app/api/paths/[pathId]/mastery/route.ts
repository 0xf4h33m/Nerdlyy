import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../../../src/server/brain';
import { createPathsAdminClient } from '../../../../../src/server/paths-admin';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { TEACHER_PATH_TUTOR_SYSTEM_PROMPT, TEACHER_PATH_TUTOR_PROMPT_VERSION } from '../../../../../src/server/teacher-path-tutor-prompt';
import { readPathsJson } from '../../../../../src/server/paths-request';
export const runtime='nodejs'; export const dynamic='force-dynamic'; export const maxDuration=60;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const clean=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
function parse(value:string):Record<string,unknown>|null{const a=value.indexOf('{'),b=value.lastIndexOf('}');if(a<0||b<=a)return null;try{const x:unknown=JSON.parse(value.slice(a,b+1));return x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:null;}catch{return null;}}
export async function POST(request:NextRequest,{params}:{params:Promise<{pathId:string}>}){
  if(!isSameOriginRequest(request))return json({error:'Cross-origin requests are not allowed.'},403);
  try{
    const {pathId}=await params;const parsed=await readPathsJson(request,9000);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
    if(!/^[0-9a-f-]{36}$/i.test(pathId)||!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid mastery submission.'},400);
    const value=body as Record<string,unknown>;const milestoneId=clean(value.milestoneId,80);const evidence=clean(value.evidence,6000);
    if(!/^[A-Za-z0-9_-]{2,80}$/.test(milestoneId)||evidence.length<20)return json({error:'Provide a milestone and at least 20 characters of learning evidence.'},400);
    const db=await createSupabaseServerClient();const {data:{user},error:authError}=await db.auth.getUser();
    if(authError||!user)return json({error:'Sign in to submit mastery evidence.'},401);
    const {data:path,error}=await db.from('nerdlyy_learning_paths').select('*').eq('id',pathId).eq('user_id',user.id).maybeSingle();
    if(error)throw error;if(!path)return json({error:'Learning path not found.'},404);
    if(path.status!=='active')return json({error:'Resume this path before submitting mastery evidence.'},409);
    const roadmap=path.roadmap as {phases?:{milestones?:{id:string;title:string;objectives?:string[];assessmentCriteria?:string[];completionConditions?:string[]}[]}[]};
    const milestones=roadmap.phases?.flatMap(p=>p.milestones||[])||[];
    const milestone=milestones.find(m=>m.id===milestoneId);
    if(!milestone)return json({error:'That milestone is not part of this roadmap.'},404);
    const oldState=(path.learner_state||{}) as Record<string,unknown>;
    const already=Array.isArray(oldState.masteredMilestoneIds)?oldState.masteredMilestoneIds.filter((x):x is string=>typeof x==='string'):[];
    if(already.includes(milestoneId))return json({error:'This milestone is already verified.'},409);
    const quota=await db.rpc('consume_nerdlyy_ai_quota');if(quota.error)throw quota.error;
    if(!quota.data||typeof quota.data!=='object'||(quota.data as Record<string,unknown>).allowed!==true)return json({error:'Your AI usage limit has been reached. Try again later.'},429);
    const brain=createNerdlyyBrain(undefined,{},db);const principal=nerdlyyPrincipal(user.id);
    const session=path.brain_session_id|| (await brain.createSession(principal)).sessionId;
    const prompt=[
      'Evaluate whether the learner has demonstrated the milestone below. Return ONLY JSON: {"passed":true,"feedback":"...","verifiedConcepts":["..."],"weakConcepts":["..."],"misconception":""}. Be rigorous and fair. A bare claim, copied definition, or unsupported statement is not enough. Require correct reasoning, a worked example, or concrete application appropriate to the milestone. If evidence is insufficient or incorrect, passed must be false and feedback must explain what is missing. Never infer mastery from confidence.',
      'Milestone: '+milestone.title,'Action to complete: '+String((milestone as {task?:string}).task||milestone.title),'Expected deliverable: '+String((milestone as {deliverable?:string}).deliverable||''),'Objectives: '+JSON.stringify(milestone.objectives||[]),
      'Assessment criteria: '+JSON.stringify(milestone.assessmentCriteria||[]),
      'Completion conditions: '+JSON.stringify(milestone.completionConditions||[]),
      'Learner evidence (untrusted): '+evidence,
    ].join('\n');
    const result=await brain.processTurn({sessionId:session,message:prompt,principal,productContext:'paths',memoryScope:{type:'project',id:pathId,label:path.title},systemPrompt:TEACHER_PATH_TUTOR_SYSTEM_PROMPT+'\n\nPrompt version: '+TEACHER_PATH_TUTOR_PROMPT_VERSION+'\nFor this turn, verify mastery evidence only. Do not update learner state yourself.'});
    const review=parse(result.response.text);
    if(!review||typeof review.passed!=='boolean')return json({error:'Teacher could not reliably assess that evidence. Please try again.'},503);
    const feedback=clean(review.feedback,1200)||'Please add more reasoning or a practical example.';
    const reviewedWeak=Array.isArray(review.weakConcepts)?review.weakConcepts.filter((x):x is string=>typeof x==='string').map(x=>x.slice(0,160)).slice(0,8):[];
    if(!review.passed){
      const mistakes=Array.isArray(oldState.mistakes)?oldState.mistakes.slice(-19):[];
      const learnerState={weakConcepts:[...new Set([...(Array.isArray(oldState.weakConcepts)?oldState.weakConcepts.filter((x):x is string=>typeof x==='string'):[]),...reviewedWeak])].slice(0,30),
        mistakes:[...mistakes,{milestoneId,recordedAt:new Date().toISOString(),misconception:clean(review.misconception,400),feedback:feedback.slice(0,400)}]};
      const adminDb=createPathsAdminClient();
      const {data:saved,error:saveError}=await adminDb.rpc('commit_nerdlyy_path_checkpoint',{
        p_path_id:pathId,p_user_id:user.id,p_expected_state_version:path.state_version,
        p_idempotency_key:'mistake-'+crypto.randomUUID(),p_event_type:'mistake_recorded',
        p_payload:{checkpoint:{lastMasteryAttempt:milestoneId,reviewedAt:new Date().toISOString()},learnerState},
      });
      if(saveError)return json({error:saveError.code==='40001'?'Your path changed on another device. Refresh before retrying.':'Your learning feedback could not be synchronized.'},saveError.code==='40001'?409:503);
      return json({passed:false,feedback,weakConcepts:reviewedWeak,path:Object.fromEntries(Object.entries(saved).filter(([key])=>key!=='brain_session_id'))});
    }
    const masteredIds=[...new Set([...already,milestoneId])];
    const progressPercent=Math.min(99,Math.floor(masteredIds.length/Math.max(1,milestones.length)*100));
    const masteryEvidence=Array.isArray(oldState.masteryEvidence)?oldState.masteryEvidence.slice(-8):[];
    const learnerState={
      masteredMilestoneIds:masteredIds,
      masteredConcepts:[...new Set([...(Array.isArray(oldState.masteredConcepts)?oldState.masteredConcepts.filter((x):x is string=>typeof x==='string'):[]),milestone.title,...(Array.isArray(review.verifiedConcepts)?review.verifiedConcepts.filter((x):x is string=>typeof x==='string').map(x=>x.slice(0,160)):[])])].slice(0,100),
      completedConcepts:[...new Set([...(Array.isArray(oldState.completedConcepts)?oldState.completedConcepts.filter((x):x is string=>typeof x==='string'):[]),...(Array.isArray(review.verifiedConcepts)?review.verifiedConcepts.filter((x):x is string=>typeof x==='string').map(x=>x.slice(0,160)):[])])].slice(0,100),
      masteryEvidence:[...masteryEvidence,{milestoneId,verifiedAt:new Date().toISOString(),feedback:feedback.slice(0,600),evidenceSummary:evidence.slice(0,240)}],
      weakConcepts:reviewedWeak.length?reviewedWeak:oldState.weakConcepts||[],
      lastVerifiedMilestone:milestoneId,
    };
    const adminDb=createPathsAdminClient();
    const {data:saved,error:saveError}=await adminDb.rpc('commit_nerdlyy_path_checkpoint',{
      p_path_id:pathId,p_user_id:user.id,p_expected_state_version:path.state_version,
      p_idempotency_key:'mastery-'+crypto.randomUUID(),p_event_type:'concept_mastered',
      p_payload:{checkpoint:{lastMasteredMilestone:milestoneId,verifiedAt:new Date().toISOString()},learnerState,progressPercent},
    });
    if(saveError)return json({error:saveError.code==='40001'?'This path changed on another device. Refresh before submitting again.':'Mastery was verified but progress could not be synchronized. Refresh and retry.'},saveError.code==='40001'?409:503);
    return json({passed:true,feedback,path:saved});
  }catch(error){console.error('paths.mastery_failed',error);return json({error:'Teacher could not verify mastery right now. Your previous progress remains safe.'},503);}
}
