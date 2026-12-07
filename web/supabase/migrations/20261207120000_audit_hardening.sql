-- Audit hardening pass (2026-12-07):
-- 1. Feedback writes become service-role only. The anon INSERT grant bypassed
--    the application-side rate limiter entirely (direct PostgREST calls with
--    the public anon key could write unlimited rows); every browser write now
--    flows through /api/feedback, which consumes the quota with a service-role
--    client before inserting.
-- 2. Achievement sharing enforces its rate limit before the share row exists,
--    so a rejected attempt can no longer leave a share without a message that
--    every later retry reports as an already-completed duplicate.
-- 3. Retention-delete and admin-dossier hot paths get supporting indexes.
-- 4. Legacy arena writes get per-user rate guards. The RPC set predates the
--    advisory-lock limiter pattern and had no cap on room or submission writes.

-- 1. Feedback: writes are service-role only (rate limited by the API route).
drop policy if exists "feedback: anyone can report" on public.feedback;
revoke insert on public.feedback from anon, authenticated;
grant insert on public.feedback to service_role;

-- 2. Achievement share: rate limit before the share row is created.
create or replace function public.share_nerdlyy_achievement(
 p_achievement_key text,p_channel_id uuid,p_client_nonce uuid
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_name text; v_message_id uuid; v_share_id uuid; v_content text;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 if p_client_nonce is null or not private.nerdlyy_connect_is_member(p_channel_id,v_user)
   or not exists(select 1 from public.nerdlyy_connect_channels where id=p_channel_id and is_archived=false)
   or not exists(select 1 from public.nerdlyy_user_achievements where user_id=v_user and achievement_key=p_achievement_key) then
   raise exception 'achievement share is unavailable' using errcode='42501';
 end if;
 if exists(select 1 from public.nerdlyy_connect_channels where id=p_channel_id and (is_read_only or is_announcement))
   and not exists(select 1 from public.nerdlyy_connect_memberships where channel_id=p_channel_id and user_id=v_user and role='moderator') then
   raise exception 'this Connect channel does not allow member posts' using errcode='42501';
 end if;
 if exists(select 1 from public.nerdlyy_connect_restrictions where user_id=v_user and (chat_banned or (chat_until is not null and chat_until>now()))) then
   raise exception 'community messaging is restricted' using errcode='42501';
 end if;
 -- An already-shared achievement returns without consuming a rate slot.
 select id,message_id into v_share_id,v_message_id from public.nerdlyy_learning_shares
   where user_id=v_user and achievement_key=p_achievement_key and channel_id=p_channel_id;
 if v_share_id is not null then
   return jsonb_build_object('shareId',v_share_id,'messageId',v_message_id,'duplicate',true);
 end if;
 -- Rate limit BEFORE the share row exists: a rejected attempt must not leave
 -- a share without a message that later retries can never complete.
 if not public.consume_nerdlyy_connect_rate_limit(v_user,'message') then
   raise exception 'community message rate limit reached; please wait before sharing again' using errcode='P0001';
 end if;
 select name into v_name from public.nerdlyy_achievement_definitions where achievement_key=p_achievement_key;
 v_content:='I unlocked the "'||v_name||'" achievement on Nerdlyy. 🎉';
 insert into public.nerdlyy_learning_shares(user_id,achievement_key,channel_id)
 values(v_user,p_achievement_key,p_channel_id)
 on conflict(user_id,achievement_key,channel_id) do nothing returning id into v_share_id;
 if v_share_id is null then
   select id,message_id into v_share_id,v_message_id from public.nerdlyy_learning_shares
     where user_id=v_user and achievement_key=p_achievement_key and channel_id=p_channel_id;
   return jsonb_build_object('shareId',v_share_id,'messageId',v_message_id,'duplicate',true);
 end if;
 insert into public.nerdlyy_connect_messages(channel_id,user_id,client_nonce,content)
 values(p_channel_id,v_user,p_client_nonce,v_content) returning id into v_message_id;
 update public.nerdlyy_learning_shares set message_id=v_message_id where id=v_share_id;
 insert into public.nerdlyy_connect_notifications(user_id,channel_id,message_id,kind,title,body,reference_type,reference_id)
 select m.user_id,p_channel_id,v_message_id,'achievement_shared','Achievement unlocked','A learner shared a verified achievement.','achievement_share',v_share_id
 from public.nerdlyy_connect_memberships m where m.channel_id=p_channel_id and m.user_id<>v_user
   and not private.nerdlyy_connect_users_blocked(m.user_id,v_user);
 return jsonb_build_object('shareId',v_share_id,'messageId',v_message_id,'duplicate',false);
end;
$function$;
revoke all on function public.share_nerdlyy_achievement(text,uuid,uuid) from public,anon;
grant execute on function public.share_nerdlyy_achievement(text,uuid,uuid) to authenticated;

-- 3. Indexes for per-call retention deletes and admin time-window queries.
create index if not exists nerdlyy_connect_rate_events_created_idx
  on public.nerdlyy_connect_rate_events (created_at);
create index if not exists nerdlyy_feedback_rate_events_created_idx
  on public.nerdlyy_feedback_rate_events (created_at);
create index if not exists nerdlyy_admin_audit_log_target_created_idx
  on public.nerdlyy_admin_audit_log (target_user_id, created_at desc);
create index if not exists nerdlyy_ai_request_log_requested_idx
  on public.nerdlyy_ai_request_log (requested_at);

-- 4. Legacy arena: per-user write guards enforced at the table level so the
--    four granted RPCs (and any future writer) share one enforcement point.
create or replace function private.nerdlyy_arena_room_creation_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_recent integer;
begin
  if new.created_by is null then return new; end if;
  select count(*)::integer into v_recent
    from public.nerdlyy_arena_rooms
    where created_by = new.created_by and created_at >= now() - interval '1 hour';
  if v_recent >= 10 then
    raise exception 'arena room creation limit reached; please wait before creating another room' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function private.nerdlyy_arena_submission_rate_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_recent integer;
begin
  if new.user_id is null then return new; end if;
  select count(*)::integer into v_recent
    from public.nerdlyy_arena_submissions
    where user_id = new.user_id and submitted_at >= now() - interval '10 minutes';
  if v_recent >= 30 then
    raise exception 'arena submission limit reached; please wait before submitting again' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists nerdlyy_arena_room_creation_guard on public.nerdlyy_arena_rooms;
create trigger nerdlyy_arena_room_creation_guard
  before insert on public.nerdlyy_arena_rooms
  for each row execute function private.nerdlyy_arena_room_creation_guard();

drop trigger if exists nerdlyy_arena_submission_rate_guard on public.nerdlyy_arena_submissions;
create trigger nerdlyy_arena_submission_rate_guard
  before insert on public.nerdlyy_arena_submissions
  for each row execute function private.nerdlyy_arena_submission_rate_guard();
