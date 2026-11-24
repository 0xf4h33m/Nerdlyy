create table if not exists public.nerdlyy_sessions (
  session_id text primary key, application_id text not null, tenant_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('active', 'closed')),
  created_at timestamptz not null, updated_at timestamptz not null,
  unique (application_id, tenant_id, user_id, session_id)
);
create table if not exists public.nerdlyy_messages (
  message_id text not null, session_id text not null, application_id text not null,
  tenant_id text not null, user_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null, role text not null check (role in ('user', 'assistant')),
  content text not null check (length(content) <= 24000), created_at timestamptz not null,
  primary key (application_id, tenant_id, user_id, session_id, message_id),
  foreign key (application_id, tenant_id, user_id, session_id)
    references public.nerdlyy_sessions (application_id, tenant_id, user_id, session_id) on delete cascade
);
create index if not exists nerdlyy_messages_session_time
  on public.nerdlyy_messages (application_id, tenant_id, user_id, session_id, created_at);
create table if not exists public.nerdlyy_turns (
  turn_id text not null, session_id text not null, application_id text not null,
  tenant_id text not null, user_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null, response jsonb not null, created_at timestamptz not null,
  primary key (application_id, tenant_id, user_id, turn_id),
  foreign key (application_id, tenant_id, user_id, session_id)
    references public.nerdlyy_sessions (application_id, tenant_id, user_id, session_id) on delete cascade
);
create index if not exists nerdlyy_turns_session_time
  on public.nerdlyy_turns (application_id, tenant_id, user_id, session_id, created_at desc);
create table if not exists public.nerdlyy_learner_observations (
  observation_id text not null, application_id text not null, tenant_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade, kind text not null,
  value jsonb not null, status text not null check (status in ('verified', 'inferred')),
  source text not null, confidence double precision not null check (confidence between 0 and 1),
  created_at timestamptz not null, expires_at timestamptz,
  primary key (application_id, tenant_id, user_id, observation_id)
);
alter table public.nerdlyy_sessions enable row level security;
alter table public.nerdlyy_messages enable row level security;
alter table public.nerdlyy_turns enable row level security;
alter table public.nerdlyy_learner_observations enable row level security;
drop policy if exists "Learners read their sessions" on public.nerdlyy_sessions;
create policy "Learners read their sessions" on public.nerdlyy_sessions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Learners read their messages" on public.nerdlyy_messages;
create policy "Learners read their messages" on public.nerdlyy_messages for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Learners read their turns" on public.nerdlyy_turns;
create policy "Learners read their turns" on public.nerdlyy_turns for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Learners manage their observations" on public.nerdlyy_learner_observations;
create policy "Learners manage their observations" on public.nerdlyy_learner_observations for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.nerdlyy_sessions, public.nerdlyy_messages, public.nerdlyy_turns, public.nerdlyy_learner_observations from PUBLIC, anon, authenticated;
grant select on public.nerdlyy_sessions, public.nerdlyy_messages, public.nerdlyy_turns to authenticated;
grant select, insert, update, delete on public.nerdlyy_learner_observations to authenticated;
grant all on public.nerdlyy_sessions, public.nerdlyy_messages, public.nerdlyy_turns, public.nerdlyy_learner_observations to service_role;
create or replace function public.commit_nerdlyy_turn(
  p_application_id text, p_tenant_id text, p_user_id uuid, p_session_id text,
  p_turn jsonb, p_messages jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_status text; v_turn_id text; v_request_id text; v_message jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'service role required' using errcode = '42501'; end if;
  if p_application_id is null or p_tenant_id is null or p_user_id is null or p_session_id is null
    or jsonb_typeof(p_turn) <> 'object' or jsonb_typeof(p_messages) <> 'array' then
    raise exception 'invalid turn payload' using errcode = '22023';
  end if;
  select status into v_status from public.nerdlyy_sessions
    where application_id = p_application_id and tenant_id = p_tenant_id
      and user_id = p_user_id and session_id = p_session_id for update;
  if not found then raise exception 'session not found' using errcode = 'P0002'; end if;
  if v_status <> 'active' then raise exception 'session is closed' using errcode = '23514'; end if;
  v_turn_id := p_turn->>'turnId'; v_request_id := p_turn->>'requestId';
  if v_turn_id is null or v_request_id is null or p_turn->>'sessionId' <> p_session_id
    or p_turn->'response'->>'sessionId' <> p_session_id
    or p_turn->'response'->>'turnId' <> v_turn_id
    or p_turn->'response'->>'requestId' <> v_request_id then
    raise exception 'turn scope mismatch' using errcode = '22023';
  end if;
  insert into public.nerdlyy_turns (turn_id,session_id,application_id,tenant_id,user_id,request_id,response,created_at)
  values (v_turn_id,p_session_id,p_application_id,p_tenant_id,p_user_id,v_request_id,p_turn->'response',(p_turn->>'createdAt')::timestamptz);
  for v_message in select value from jsonb_array_elements(p_messages) loop
    if v_message->>'request_id' <> v_request_id or v_message->>'role' not in ('user','assistant') then
      raise exception 'message scope mismatch' using errcode = '22023';
    end if;
    insert into public.nerdlyy_messages (message_id,session_id,application_id,tenant_id,user_id,request_id,role,content,created_at)
    values (v_message->>'message_id',p_session_id,p_application_id,p_tenant_id,p_user_id,v_request_id,v_message->>'role',v_message->>'content',(v_message->>'created_at')::timestamptz);
  end loop;
  update public.nerdlyy_sessions set updated_at = greatest(updated_at,(p_turn->>'createdAt')::timestamptz)
    where application_id=p_application_id and tenant_id=p_tenant_id and user_id=p_user_id and session_id=p_session_id;
end;
$$;
revoke all on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb) to service_role;
