import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../../src/server/request-origin';
import { createPathsAdminClient } from '../../../../../src/server/paths-admin';
import { readPathsJson } from '../../../../../src/server/paths-request';
export const runtime='nodejs'; export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(request:NextRequest,{params}:{params:Promise<{pathId:string}>}) {
  if(!isSameOriginRequest(request))return json({error:'Cross-origin requests are not allowed.'},403);
  try {
    const {pathId}=await params; const parsed=await readPathsJson(request,20000);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value;
    if(!/^[0-9a-f-]{36}$/i.test(pathId)||!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid checkpoint.'},400);
    const v=body as Record<string,unknown>; const version=Number(v.stateVersion); const key=typeof v.idempotencyKey==='string'?v.idempotencyKey:crypto.randomUUID();
    const type='checkpoint';
    if(!Number.isSafeInteger(version)||version<1||!/^([A-Za-z0-9._:-]){8,128}$/.test(key))return json({error:'Invalid checkpoint version.'},400);
    const db=await createSupabaseServerClient(); const {data:{user},error:authError}=await db.auth.getUser();
    if(authError||!user)return json({error:'Sign in to save your learning progress.'},401);
    const raw=v.payload&&typeof v.payload==='object'&&!Array.isArray(v.payload)?v.payload as Record<string,unknown>:{};
    const payload={...(raw.checkpoint&&typeof raw.checkpoint==='object'&&!Array.isArray(raw.checkpoint)?{checkpoint:raw.checkpoint}:{}),...(typeof raw.sessionSummary==='string'?{sessionSummary:raw.sessionSummary.slice(0,4000)}:{})};
    const adminDb=createPathsAdminClient();
    const {data,error}=await adminDb.rpc('commit_nerdlyy_path_checkpoint',{p_path_id:pathId,p_user_id:user.id,p_expected_state_version:version,p_idempotency_key:key,p_event_type:type,p_payload:payload});
    if(error)return json({error:error.code==='40001'?'This path changed on another device. Reload the latest state before continuing.':'Your checkpoint could not be saved.'},error.code==='40001'?409:503);
    return json({path:Object.fromEntries(Object.entries(data).filter(([key])=>key!=='brain_session_id'))});
  } catch { return json({error:'Your checkpoint could not be saved.'},503); }
}
