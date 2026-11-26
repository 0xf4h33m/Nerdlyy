-- Use the verified learner's Supabase session instead of requiring a service-role secret.
drop policy if exists "Learners create their sessions" on public.nerdlyy_sessions;
create policy "Learners create their sessions" on public.nerdlyy_sessions
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Learners update their sessions" on public.nerdlyy_sessions;
create policy "Learners update their sessions" on public.nerdlyy_sessions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Learners add their messages" on public.nerdlyy_messages;
create policy "Learners add their messages" on public.nerdlyy_messages
  for insert to authenticated with check (auth.uid() = user_id);
grant insert, update on public.nerdlyy_sessions to authenticated;
grant insert on public.nerdlyy_messages to authenticated;

create table if not exists public.nerdlyy_admin_allowlist (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.nerdlyy_admin_allowlist enable row level security;
revoke all on public.nerdlyy_admin_allowlist from public, anon, authenticated;
insert into public.nerdlyy_admin_allowlist (email)
values ('0xf4h33m@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_nerdlyy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.nerdlyy_admin_allowlist a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$fn$;
revoke all on function public.is_nerdlyy_admin() from public, anon;
grant execute on function public.is_nerdlyy_admin() to authenticated;

create or replace function public.commit_nerdlyy_turn(
  p_application_id text, p_tenant_id text, p_user_id uuid, p_session_id text,
  p_turn jsonb, p_messages jsonb
) returns void language plpgsql security definer set search_path = public as $fn$
declare
  v_status text; v_turn_id text; v_request_id text; v_message jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role'
    and not (auth.role() = 'authenticated' and auth.uid() = p_user_id) then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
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
$fn$;
revoke all on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb) from public, anon;
grant execute on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb) to authenticated, service_role;
