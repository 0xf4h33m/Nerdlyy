-- Nerdlyy Paths: server-authoritative personalized learning state.
create table if not exists public.nerdlyy_learning_paths (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  goal text not null check (char_length(goal) between 10 and 2000),
  category text not null default 'custom' check (char_length(category) <= 80),
  current_level text not null default 'unknown' check (current_level in ('beginner','intermediate','advanced','unknown')),
  target_level text not null default 'proficient' check (char_length(target_level) <= 80),
  weekly_minutes integer not null default 300 check (weekly_minutes between 30 and 3000),
  target_date date,
  pace text not null default 'steady' check (pace in ('relaxed','steady','intensive')),
  requirements text not null default '' check (char_length(requirements) <= 2000),
  status text not null default 'assessment' check (status in ('assessment','active','paused','completed','archived')),
  assessment jsonb not null default '{}'::jsonb,
  roadmap jsonb not null default '{}'::jsonb,
  roadmap_version integer not null default 0 check (roadmap_version >= 0),
  state_version bigint not null default 1 check (state_version >= 1),
  learner_state jsonb not null default '{}'::jsonb,
  checkpoint jsonb not null default '{}'::jsonb,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  brain_session_id text,
  session_summary text not null default '' check (char_length(session_summary) <= 4000),
  total_study_seconds bigint not null default 0 check (total_study_seconds >= 0),
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists nerdlyy_learning_paths_user_updated
  on public.nerdlyy_learning_paths(user_id, updated_at desc);
create index if not exists nerdlyy_learning_paths_user_status
  on public.nerdlyy_learning_paths(user_id, status, updated_at desc);

create table if not exists public.nerdlyy_learning_path_events (
  id bigint generated always as identity primary key,
  path_id uuid not null references public.nerdlyy_learning_paths(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 128),
  event_type text not null check (event_type in ('checkpoint','activity_completed','concept_mastered','mistake_recorded','session_summary','paused','resumed','goal_updated','roadmap_revised')),
  payload jsonb not null default '{}'::jsonb check (octet_length(payload::text) <= 16000),
  state_version bigint not null,
  created_at timestamptz not null default now(),
  unique(path_id, idempotency_key)
);
create unique index if not exists nerdlyy_turns_request_idempotency
  on public.nerdlyy_turns(application_id,tenant_id,user_id,session_id,request_id);
alter table public.nerdlyy_learning_path_events drop constraint if exists nerdlyy_learning_path_events_event_type_check;
alter table public.nerdlyy_learning_path_events add constraint nerdlyy_learning_path_events_event_type_check check (event_type in ('checkpoint','activity_completed','concept_mastered','mistake_recorded','session_summary','paused','resumed','goal_updated','roadmap_revised','goal_completed'));

create index if not exists nerdlyy_learning_path_events_user_path
  on public.nerdlyy_learning_path_events(user_id, path_id, created_at desc);

alter table public.nerdlyy_learning_paths enable row level security;
alter table public.nerdlyy_learning_path_events enable row level security;
drop policy if exists "Learners read own paths" on public.nerdlyy_learning_paths;
create policy "Learners read own paths" on public.nerdlyy_learning_paths for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Learners create own paths" on public.nerdlyy_learning_paths;
create policy "Learners create own paths" on public.nerdlyy_learning_paths for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Learners read own path events" on public.nerdlyy_learning_path_events;
create policy "Learners read own path events" on public.nerdlyy_learning_path_events for select to authenticated using (auth.uid() = user_id);
revoke all on public.nerdlyy_learning_paths, public.nerdlyy_learning_path_events from public, anon;
revoke insert, update, delete on public.nerdlyy_learning_path_events from authenticated;
grant select, insert on public.nerdlyy_learning_paths to authenticated;
grant select on public.nerdlyy_learning_path_events to authenticated;
grant all on public.nerdlyy_learning_paths, public.nerdlyy_learning_path_events to service_role;

create or replace function public.save_nerdlyy_path_roadmap(
  p_path_id uuid, p_user_id uuid, p_expected_state_version bigint, p_progress_percent integer, p_assessment jsonb, p_roadmap jsonb, p_learner_state jsonb
) returns public.nerdlyy_learning_paths
language plpgsql security definer set search_path = public as $$
declare v_path public.nerdlyy_learning_paths;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then raise exception 'service role required' using errcode='42501'; end if;
  if p_progress_percent is null or p_progress_percent not between 0 and 99 or p_assessment is null or p_roadmap is null or p_learner_state is null
    or jsonb_typeof(p_assessment) <> 'object' or jsonb_typeof(p_roadmap) <> 'object' or jsonb_typeof(p_learner_state) <> 'object'
    or octet_length(p_roadmap::text) > 100000 or octet_length(p_learner_state::text) > 20000 then
    raise exception 'invalid roadmap payload' using errcode='22023';
  end if;
  select * into v_path from public.nerdlyy_learning_paths
    where id=p_path_id and user_id=p_user_id for update;
  if not found then raise exception 'path not found' using errcode='P0002'; end if;
  if v_path.state_version <> p_expected_state_version then
    raise exception 'path state conflict' using errcode='40001';
  end if;
  if v_path.status in ('completed','archived') then raise exception 'path is not editable' using errcode='23514'; end if;
  update public.nerdlyy_learning_paths set assessment=p_assessment, roadmap=p_roadmap,
    learner_state=p_learner_state, progress_percent=p_progress_percent, roadmap_version=roadmap_version+1, state_version=state_version+1,
    status='active', updated_at=now(), last_active_at=now()
    where id=p_path_id returning * into v_path;
  return v_path;
end;
$$;
revoke all on function public.save_nerdlyy_path_roadmap(uuid,uuid,bigint,integer,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.save_nerdlyy_path_roadmap(uuid,uuid,bigint,integer,jsonb,jsonb,jsonb) to service_role;

create or replace function public.commit_nerdlyy_path_checkpoint(
  p_path_id uuid, p_user_id uuid, p_expected_state_version bigint, p_idempotency_key text,
  p_event_type text, p_payload jsonb
) returns public.nerdlyy_learning_paths
language plpgsql security definer set search_path = public as $$
declare v_path public.nerdlyy_learning_paths; v_existing public.nerdlyy_learning_path_events;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then raise exception 'service role required' using errcode='42501'; end if;
  if p_idempotency_key is null or p_event_type is null or p_payload is null
    or p_idempotency_key !~ '^[A-Za-z0-9._:-]{8,128}$'
    or p_event_type not in ('checkpoint','activity_completed','concept_mastered','mistake_recorded','session_summary','paused','resumed','goal_updated','roadmap_revised')
    or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 16000
    or (p_event_type in ('concept_mastered','mistake_recorded') and (p_payload->'learnerState' is null or jsonb_typeof(p_payload->'learnerState') <> 'object')) then
    raise exception 'invalid checkpoint payload' using errcode='22023';
  end if;
  select * into v_path from public.nerdlyy_learning_paths
    where id=p_path_id and user_id=p_user_id for update;
  if not found then raise exception 'path not found' using errcode='P0002'; end if;
  select * into v_existing from public.nerdlyy_learning_path_events
    where path_id=p_path_id and idempotency_key=p_idempotency_key;
  if found then return v_path; end if;
  if v_path.state_version <> p_expected_state_version then
    raise exception 'path state conflict' using errcode='40001';
  end if;
  if v_path.status in ('completed','archived') then raise exception 'path is not editable' using errcode='23514'; end if;
  update public.nerdlyy_learning_paths set
    checkpoint=case when p_payload ? 'checkpoint' then p_payload->'checkpoint' else checkpoint end,
    session_summary=case when p_payload ? 'sessionSummary' then left(p_payload->>'sessionSummary',4000) else session_summary end,
    learner_state=(learner_state || case when p_event_type in ('concept_mastered','mistake_recorded') and p_payload ? 'learnerState' then p_payload->'learnerState' else '{}'::jsonb end)
      || jsonb_build_object('streakDays',case
        when learner_state->>'lastStudyDate'=to_char(current_date,'YYYY-MM-DD') then coalesce((learner_state->>'streakDays')::integer,1)
        when learner_state->>'lastStudyDate'=to_char(current_date-1,'YYYY-MM-DD') then coalesce((learner_state->>'streakDays')::integer,0)+1
        else 1 end,'lastStudyDate',to_char(current_date,'YYYY-MM-DD')),
    progress_percent=case when p_event_type='concept_mastered' and p_payload ? 'progressPercent' then greatest(progress_percent,least(99,greatest(0,(p_payload->>'progressPercent')::integer))) else progress_percent end,
    status=case when p_event_type='paused' then 'paused' when p_event_type='resumed' then 'active' else status end,
    total_study_seconds=case when p_payload ? 'addStudySeconds' then total_study_seconds + least(3600,greatest(0,(p_payload->>'addStudySeconds')::integer)) else total_study_seconds end,
    state_version=state_version+1, updated_at=now(), last_active_at=now()
    where id=p_path_id returning * into v_path;
  insert into public.nerdlyy_learning_path_events(path_id,user_id,idempotency_key,event_type,payload,state_version)
    values(p_path_id,p_user_id,p_idempotency_key,p_event_type,p_payload,v_path.state_version);
  return v_path;
end;
$$;
revoke all on function public.commit_nerdlyy_path_checkpoint(uuid,uuid,bigint,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.commit_nerdlyy_path_checkpoint(uuid,uuid,bigint,text,text,jsonb) to service_role;


create or replace function public.complete_nerdlyy_learning_path(
  p_path_id uuid, p_user_id uuid, p_expected_state_version bigint, p_idempotency_key text, p_completion jsonb
) returns public.nerdlyy_learning_paths language plpgsql security definer set search_path=public as $$
declare v_path public.nerdlyy_learning_paths; v_existing public.nerdlyy_learning_path_events;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then raise exception 'service role required' using errcode='42501'; end if;
  if p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9._:-]{8,128}$' or p_completion is null
    or jsonb_typeof(p_completion) <> 'object' or octet_length(p_completion::text) > 8000
    or p_completion->'allMilestonesVerified' is distinct from 'true'::jsonb
    or p_completion->'masteredMilestoneIds' is null or jsonb_typeof(p_completion->'masteredMilestoneIds') <> 'array' then
    raise exception 'invalid goal verification' using errcode='22023';
  end if;
  select * into v_path from public.nerdlyy_learning_paths where id=p_path_id and user_id=p_user_id for update;
  if not found then raise exception 'path not found' using errcode='P0002'; end if;
  select * into v_existing from public.nerdlyy_learning_path_events where path_id=p_path_id and idempotency_key=p_idempotency_key;
  if found then return v_path; end if;
  if v_path.state_version <> p_expected_state_version then raise exception 'path state conflict' using errcode='40001'; end if;
  if v_path.status <> 'active' then raise exception 'path is not active' using errcode='23514'; end if;
  if coalesce(v_path.learner_state->'masteredMilestoneIds','[]'::jsonb) <> p_completion->'masteredMilestoneIds' then
    raise exception 'mastery evidence changed' using errcode='40001';
  end if;
  update public.nerdlyy_learning_paths set status='completed', progress_percent=100,
    learner_state=learner_state || jsonb_build_object('goalCompletion',p_completion),
    state_version=state_version+1, updated_at=now(), last_active_at=now()
    where id=p_path_id returning * into v_path;
  insert into public.nerdlyy_learning_path_events(path_id,user_id,idempotency_key,event_type,payload,state_version)
    values(p_path_id,p_user_id,p_idempotency_key,'goal_completed',p_completion,v_path.state_version);
  return v_path;
end;
$$;
revoke all on function public.complete_nerdlyy_learning_path(uuid,uuid,bigint,text,jsonb) from public, anon, authenticated;
grant execute on function public.complete_nerdlyy_learning_path(uuid,uuid,bigint,text,jsonb) to service_role;

create or replace function public.archive_nerdlyy_learning_path(p_path_id uuid, p_user_id uuid, p_expected_state_version bigint)
returns public.nerdlyy_learning_paths language plpgsql security definer set search_path=public as $$
declare v_path public.nerdlyy_learning_paths;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then raise exception 'service role required' using errcode='42501'; end if;
  update public.nerdlyy_learning_paths set status='archived', state_version=state_version+1, updated_at=now()
    where id=p_path_id and user_id=p_user_id and state_version=p_expected_state_version and status not in ('completed','archived')
    returning * into v_path;
  if not found then raise exception 'path not found or state conflict' using errcode='40001'; end if;
  return v_path;
end;
$$;
revoke all on function public.archive_nerdlyy_learning_path(uuid,uuid,bigint) from public, anon, authenticated;
grant execute on function public.archive_nerdlyy_learning_path(uuid,uuid,bigint) to service_role;


create or replace function public.update_nerdlyy_path_goal(
  p_path_id uuid, p_user_id uuid, p_expected_state_version bigint, p_goal text,
  p_target_level text, p_weekly_minutes integer, p_pace text
) returns public.nerdlyy_learning_paths language plpgsql security definer set search_path=public as $$
declare v_path public.nerdlyy_learning_paths;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then raise exception 'service role required' using errcode='42501'; end if;
  if p_goal is null or p_target_level is null or p_weekly_minutes is null or p_pace is null
    or char_length(trim(p_goal)) < 10 or char_length(p_goal) > 2000 or char_length(trim(p_target_level)) < 2
    or p_weekly_minutes < 30 or p_weekly_minutes > 3000 or p_pace not in ('relaxed','steady','intensive') then
    raise exception 'invalid learning goal' using errcode='22023';
  end if;
  update public.nerdlyy_learning_paths set goal=trim(p_goal), target_level=trim(p_target_level),
    weekly_minutes=p_weekly_minutes, pace=p_pace, state_version=state_version+1, updated_at=now(), last_active_at=now()
    where id=p_path_id and user_id=p_user_id and state_version=p_expected_state_version and status not in ('completed','archived')
    returning * into v_path;
  if not found then raise exception 'path not found or state conflict' using errcode='40001'; end if;
  return v_path;
end;
$$;
revoke all on function public.update_nerdlyy_path_goal(uuid,uuid,bigint,text,text,integer,text) from public, anon, authenticated;
grant execute on function public.update_nerdlyy_path_goal(uuid,uuid,bigint,text,text,integer,text) to service_role;

do $$ begin
  alter publication supabase_realtime add table public.nerdlyy_learning_paths;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
