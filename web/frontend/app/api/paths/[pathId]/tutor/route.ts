import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { createNerdlyyBrain, nerdlyyPrincipal } from '../../../../../src/server/brain';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { TEACHER_PATH_TUTOR_SYSTEM_PROMPT, TEACHER_PATH_TUTOR_PROMPT_VERSION } from '../../../../../src/server/teacher-path-tutor-prompt';
import { createPathsAdminClient } from '../../../../../src/server/paths-admin';
import { readPathsJson } from '../../../../../src/server/paths-request';
export const runtime='nodejs'; export const dynamic='force-dynamic'; export const maxDuration=60;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(request:NextRequest,{params}:{params:Promise<{pathId:string}>}) {
  if(!isSameOriginRequest(request))return json({error:'Cross-origin requests are not allowed.'},403);
  try {
    const {pathId}=await params; if(!/^[0-9a-f-]{36}$/i.test(pathId))return json({error:'Learning path not found.'},404);
    const parsed=await readPathsJson(request,8000);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Write a message to Teacher.'},400);
    const value=body as Record<string,unknown>; const message=typeof value.message==='string'?value.message.trim().slice(0,5000):'';
    const requestId=typeof value.requestId==='string'&&/^[A-Za-z0-9._:-]{8,100}$/.test(value.requestId)?value.requestId:crypto.randomUUID();
    if(message.length<1)return json({error:'Write a message to Teacher.'},400);
    const db=await createSupabaseServerClient(); const {data:{user},error:authError}=await db.auth.getUser();
    if(authError||!user)return json({error:'Sign in to continue learning with Teacher.'},401);
    const {data:path,error}=await db.from('nerdlyy_learning_paths').select('id,user_id,title,goal,roadmap,roadmap_version,state_version,checkpoint,learner_state,progress_percent,session_summary,last_active_at,brain_session_id,status').eq('id',pathId).eq('user_id',user.id).maybeSingle();
    if(error)throw error; if(!path)return json({error:'Learning path not found.'},404);
    if(path.status!=='active'||!path.brain_session_id)return json({error:'Resume this learning path before chatting with Teacher.'},409);
    const brain=createNerdlyyBrain(undefined,{},db); const principal=nerdlyyPrincipal(user.id);
    // Check the idempotency record before charging quota. A client retry after a
    // completed turn must return the original answer without consuming another turn.
    const {data:existingTurn,error:existingError}=await db.from('nerdlyy_turns').select('response').eq('application_id','nerdlyy-web').eq('tenant_id','default').eq('user_id',user.id).eq('session_id',path.brain_session_id).eq('request_id',requestId).maybeSingle();
    if(existingError)throw existingError;
    let result=existingTurn?.response as Awaited<ReturnType<typeof brain.processTurn>>|undefined;
    if(!result){
      const quota=await db.rpc('consume_nerdlyy_ai_quota'); if(quota.error)throw quota.error;
      if(!quota.data||typeof quota.data!=='object'||(quota.data as Record<string,unknown>).allowed!==true)return json({error:'Your AI usage limit has been reached. Try again later.'},429);
      const state={goal:path.goal,roadmap:path.roadmap,roadmapVersion:path.roadmap_version,stateVersion:path.state_version,checkpoint:path.checkpoint,learnerState:path.learner_state,progressPercent:path.progress_percent,sessionSummary:path.session_summary};
      const trustedContext='\n\nAUTHORITATIVE PATH CONTEXT (server loaded; do not infer missing fields):\n'+JSON.stringify(state).slice(0,14000);
      result=await brain.processTurn({requestId,sessionId:path.brain_session_id,message,principal,signal:request.signal,productContext:'paths',memoryScope:{type:'project',id:pathId,label:path.title},systemPrompt:TEACHER_PATH_TUTOR_SYSTEM_PROMPT+'\n\nPrompt version: '+TEACHER_PATH_TUTOR_PROMPT_VERSION+trustedContext});
    }
    if(!result)throw new Error('Teacher returned no learning-path response.');
    const summary=result.contextUpdate.summary||path.session_summary||'';
    const elapsedSinceCheckpoint=path.last_active_at?Math.floor((Date.now()-Date.parse(path.last_active_at))/1000):0;
    const addStudySeconds=Math.max(0,Math.min(300,Number.isFinite(elapsedSinceCheckpoint)?elapsedSinceCheckpoint:0));
    const adminDb=createPathsAdminClient();
    const {data:saved,error:checkpointError}=await adminDb.rpc('commit_nerdlyy_path_checkpoint',{
      p_path_id:pathId,p_user_id:user.id,p_expected_state_version:path.state_version,p_idempotency_key:'turn-'+requestId,
      p_event_type:'checkpoint',p_payload:{checkpoint:{lastInteractionAt:new Date().toISOString(),lastMessage:message.slice(0,300)},sessionSummary:summary,addStudySeconds},
    });
    if(checkpointError)return json({error:checkpointError.code==='40001'?'Your path changed in another tab. Refresh to load the latest checkpoint.':'Teacher replied, but the checkpoint could not be synchronized. Refresh before continuing.'},checkpointError.code==='40001'?409:503);
    return json({reply:result.response.text,visuals:result.response.presentation.visuals,path:Object.fromEntries(Object.entries(saved).filter(([key])=>key!=='brain_session_id')),requestId});
  } catch(error){console.error('paths.tutor_failed',error);return json({error:'Teacher could not respond right now. Your previous checkpoint remains safe.'},503);}
}
