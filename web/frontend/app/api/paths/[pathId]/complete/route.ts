import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../../../src/server/brain';
import { createPathsAdminClient } from '../../../../../src/server/paths-admin';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { TEACHER_PATH_TUTOR_SYSTEM_PROMPT, TEACHER_PATH_TUTOR_PROMPT_VERSION } from '../../../../../src/server/teacher-path-tutor-prompt';
import { readPathsJson } from '../../../../../src/server/paths-request';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const clean=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
function parse(value:string):Record<string,unknown>|null{const a=value.indexOf('{'),b=value.lastIndexOf('}');if(a<0||b<=a)return null;try{const x:unknown=JSON.parse(value.slice(a,b+1));return x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:null;}catch{return null;}}
export async function POST(request:NextRequest,{params}:{params:Promise<{pathId:string}>}){
 if(!isSameOriginRequest(request))return json({error:'Cross-origin requests are not allowed.'},403);
 try{
  const {pathId}=await params;const parsed=await readPathsJson(request,9000);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
  if(!/^[0-9a-f-]{36}$/i.test(pathId)||!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid goal verification submission.'},400);
  const evidence=clean((body as Record<string,unknown>).evidence,6000);if(evidence.length<20)return json({error:'Add a detailed explanation or practical demonstration of what you can now do.'},400);
  const db=await createSupabaseServerClient();const {data:{user},error:authError}=await db.auth.getUser();if(authError||!user)return json({error:'Sign in to verify your learning goal.'},401);
  const {data:path,error}=await db.from('nerdlyy_learning_paths').select('*').eq('id',pathId).eq('user_id',user.id).maybeSingle();if(error)throw error;if(!path)return json({error:'Learning path not found.'},404);
  if(path.status!=='active')return json({error:'Resume this path before verifying your goal.'},409);
  const roadmap=path.roadmap as {phases?:{milestones?:{id:string;title:string;objectives?:string[];completionConditions?:string[]}[]}[]};
  const milestones=roadmap.phases?.flatMap(p=>p.milestones||[])||[];
  const state=(path.learner_state||{}) as Record<string,unknown>;
  const mastered=Array.isArray(state.masteredMilestoneIds)?state.masteredMilestoneIds.filter((x):x is string=>typeof x==='string'):[];
  const missing=milestones.filter(m=>!mastered.includes(m.id));
  if(!milestones.length||missing.length)return json({error:'Complete and demonstrate every milestone before requesting final goal verification.',missing:missing.map(m=>m.title)},409);
  const quota=await db.rpc('consume_nerdlyy_ai_quota');if(quota.error)throw quota.error;if(!quota.data||typeof quota.data!=='object'||(quota.data as Record<string,unknown>).allowed!==true)return json({error:'Your AI usage limit has been reached. Try again later.'},429);
  const brain=createNerdlyyBrain(undefined,{maxOutputTokens:1800,maxCostUsd:0.08},db);const principal=nerdlyyPrincipal(user.id);
  const prompt=['Determine whether the learner has genuinely achieved the original goal. Return ONLY JSON: {"passed":true,"feedback":"...","remainingGaps":["..."]}. Require all milestone mastery records plus final evidence that demonstrates transfer/application of the skill. Do not pass based on confidence, attendance, or copied definitions. If the goal is broad, require representative practical evidence. If evidence is insufficient, passed=false and explain the remaining gap.','Original goal: '+path.goal,'Target proficiency: '+path.target_level,'Verified roadmap: '+JSON.stringify(path.roadmap).slice(0,12000),'Verified mastery evidence: '+JSON.stringify(state.masteryEvidence||[]).slice(0,9000),'Learner final evidence (untrusted): '+evidence].join('\n');
  const result=await brain.processTurn({sessionId:path.brain_session_id,message:prompt,principal,productContext:'paths',memoryScope:{type:'project',id:pathId,label:path.title},systemPrompt:TEACHER_PATH_TUTOR_SYSTEM_PROMPT+'\n\nPrompt version: '+TEACHER_PATH_TUTOR_PROMPT_VERSION+'\nThis is final goal verification. Only the backend may mark the path completed.'});
  const review=parse(result.response.text);if(!review||typeof review.passed!=='boolean')return json({error:'Teacher could not reliably verify the goal. Please try again.'},503);
  const feedback=clean(review.feedback,1200)||'Your evidence needs more detail.';
  if(!review.passed)return json({passed:false,feedback,remainingGaps:Array.isArray(review.remainingGaps)?review.remainingGaps.filter((x):x is string=>typeof x==='string').slice(0,10):[]});
  const admin=createPathsAdminClient();
  const {data:saved,error:saveError}=await admin.rpc('complete_nerdlyy_learning_path',{p_path_id:pathId,p_user_id:user.id,p_expected_state_version:path.state_version,p_idempotency_key:'goal-complete-'+crypto.randomUUID(),p_completion:{verifiedAt:new Date().toISOString(),feedback,evidenceSummary:evidence.slice(0,500),masteredMilestoneIds:mastered,allMilestonesVerified:true}});
  if(saveError)return json({error:saveError.code==='40001'?'Your path changed on another device. Refresh and retry final verification.':'The verified completion could not be synchronized.'},saveError.code==='40001'?409:503);
  return json({passed:true,feedback,path:Object.fromEntries(Object.entries(saved).filter(([key])=>key!=='brain_session_id'))});
 }catch(error){console.error('paths.completion_failed',error);return json({error:'Teacher could not verify the learning goal right now. Your progress remains safe.'},503);}
}
