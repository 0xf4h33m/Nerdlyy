-- Persistent learner activity and authenticated multiplayer Arena rooms.
-- Competition results remain pending until a separately isolated judge is deployed.

create table if not exists public.nerdlyy_learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('python_track', 'practice_labs')),
  item_id text not null check (char_length(item_id) between 1 and 100),
  status text not null default 'started' check (status in ('started', 'completed')),
  attempts integer not null default 0 check (attempts >= 0),
  best_score integer not null default 0 check (best_score between 0 and 100),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, feature, item_id),
  check ((status = 'started' and completed_at is null) or status = 'completed')
);

alter table public.nerdlyy_learning_progress enable row level security;
revoke all on public.nerdlyy_learning_progress from public, anon, authenticated;
grant select on public.nerdlyy_learning_progress to authenticated;

drop policy if exists "Learners read their learning progress" on public.nerdlyy_learning_progress;
create policy "Learners read their learning progress"
  on public.nerdlyy_learning_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.record_nerdlyy_progress(
  p_feature text,
  p_item_id text,
  p_status text,
  p_score integer
)
returns public.nerdlyy_learning_progress
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_progress public.nerdlyy_learning_progress;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
  if p_feature is null or p_feature not in ('python_track', 'practice_labs')
    or p_item_id is null or char_length(p_item_id) not between 1 and 100
    or p_status is null or p_status not in ('started', 'completed')
    or p_score is null or p_score not between 0 and 100
    or (p_status = 'completed' and p_score <> 100) then
    raise exception 'invalid learning progress payload' using errcode = '22023';
  end if;

  insert into public.nerdlyy_learning_progress
    (user_id, feature, item_id, status, attempts, best_score, completed_at, created_at, updated_at)
  values
    (v_user_id, p_feature, p_item_id, p_status, 1, p_score,
      case when p_status = 'completed' then now() else null end, now(), now())
  on conflict (user_id, feature, item_id) do update set
    attempts = public.nerdlyy_learning_progress.attempts + 1,
    best_score = greatest(public.nerdlyy_learning_progress.best_score, excluded.best_score),
    status = case
      when public.nerdlyy_learning_progress.status = 'completed' or excluded.status = 'completed'
      then 'completed' else 'started' end,
    completed_at = coalesce(public.nerdlyy_learning_progress.completed_at, excluded.completed_at),
    updated_at = now()
  returning * into v_progress;

  return v_progress;
end;
$fn$;

revoke all on function public.record_nerdlyy_progress(text, text, text, integer) from public, anon;
grant execute on function public.record_nerdlyy_progress(text, text, text, integer) to authenticated;

create table if not exists public.nerdlyy_arena_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-F0-9]{12}$'),
  created_by uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('race', 'golf', 'hp', 'royale')),
  status text not null default 'waiting' check (status in ('waiting', 'active', 'completed')),
  max_players integer not null default 4 check (max_players between 2 and 8),
  round_number integer not null default 1 check (round_number >= 1),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index if not exists nerdlyy_arena_rooms_created_at
  on public.nerdlyy_arena_rooms (created_at desc);

create table if not exists public.nerdlyy_arena_members (
  room_id uuid not null references public.nerdlyy_arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  state text not null default 'active' check (state in ('active', 'left', 'eliminated')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists nerdlyy_arena_members_user
  on public.nerdlyy_arena_members (user_id, joined_at desc);

create table if not exists public.nerdlyy_arena_submissions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.nerdlyy_arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  judge_status text not null default 'pending'
    check (judge_status in ('pending', 'accepted', 'rejected', 'failed')),
  passed_tests integer,
  total_tests integer,
  execution_ms integer,
  submitted_at timestamptz not null default now(),
  unique (room_id, user_id, round_number)
);

-- Source is deliberately separated from the participant-readable submission metadata.
-- Only database-owned roles and the future isolated judge can read this table.
create table if not exists public.nerdlyy_arena_submission_code (
  submission_id uuid primary key references public.nerdlyy_arena_submissions(id) on delete cascade,
  room_id uuid not null references public.nerdlyy_arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_code text not null check (char_length(source_code) between 1 and 16000),
  created_at timestamptz not null default now()
);

create index if not exists nerdlyy_arena_submissions_room_time
  on public.nerdlyy_arena_submissions (room_id, submitted_at desc);

alter table public.nerdlyy_arena_rooms enable row level security;
alter table public.nerdlyy_arena_members enable row level security;
alter table public.nerdlyy_arena_submissions enable row level security;
alter table public.nerdlyy_arena_submission_code enable row level security;

revoke all on public.nerdlyy_arena_rooms, public.nerdlyy_arena_members,
  public.nerdlyy_arena_submissions, public.nerdlyy_arena_submission_code
  from public, anon, authenticated;
grant select on public.nerdlyy_arena_rooms, public.nerdlyy_arena_members,
  public.nerdlyy_arena_submissions to authenticated;
grant all on public.nerdlyy_arena_rooms, public.nerdlyy_arena_members,
  public.nerdlyy_arena_submissions, public.nerdlyy_arena_submission_code
  to service_role;

-- Keep helper RPCs outside PostgREST's exposed public schema.
create schema if not exists nerdlyy_private;
revoke all on schema nerdlyy_private from public, anon;
grant usage on schema nerdlyy_private to authenticated;

create or replace function nerdlyy_private.is_nerdlyy_arena_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1 from public.nerdlyy_arena_members m
    where m.room_id = p_room_id
      and m.user_id = auth.uid()
      and m.state = 'active'
  );
$fn$;

revoke all on function nerdlyy_private.is_nerdlyy_arena_member(uuid) from public, anon;
grant execute on function nerdlyy_private.is_nerdlyy_arena_member(uuid) to authenticated;

drop policy if exists "Arena members read their rooms" on public.nerdlyy_arena_rooms;
create policy "Arena members read their rooms"
  on public.nerdlyy_arena_rooms for select to authenticated
  using (nerdlyy_private.is_nerdlyy_arena_member(id));

drop policy if exists "Arena participants read room members" on public.nerdlyy_arena_members;
create policy "Arena participants read room members"
  on public.nerdlyy_arena_members for select to authenticated
  using (nerdlyy_private.is_nerdlyy_arena_member(room_id));

drop policy if exists "Arena participants read room submissions" on public.nerdlyy_arena_submissions;
create policy "Arena participants read room submissions"
  on public.nerdlyy_arena_submissions for select to authenticated
  using (nerdlyy_private.is_nerdlyy_arena_member(room_id));

create or replace function public.create_nerdlyy_arena_room(
  p_mode text,
  p_max_players integer default 4
)
returns table (room_id uuid, room_code text)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_room_id uuid := gen_random_uuid();
  v_room_code text;
  v_display_name text;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
  if p_mode is null or p_mode not in ('race', 'golf', 'hp', 'royale')
    or p_max_players is null or p_max_players not between 2 and 8 then
    raise exception 'invalid Arena room settings' using errcode = '22023';
  end if;

  select coalesce(
    nullif(left(regexp_replace(btrim(p.display_name), '[[:cntrl:]]', '', 'g'), 80), ''),
    nullif(left(regexp_replace(btrim(auth.jwt() -> 'user_metadata' ->> 'full_name'), '[[:cntrl:]]', '', 'g'), 80), ''),
    nullif(left(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), 80), ''),
    'Learner'
  ) into v_display_name
  from (select 1) seed
  left join public.nerdlyy_profiles p on p.user_id = v_user_id;

  loop
    v_room_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    exit when not exists (
      select 1 from public.nerdlyy_arena_rooms r where r.room_code = v_room_code
    );
  end loop;

  insert into public.nerdlyy_arena_rooms (id, room_code, created_by, mode, max_players)
  values (v_room_id, v_room_code, v_user_id, p_mode, p_max_players);

  insert into public.nerdlyy_arena_members (room_id, user_id, display_name)
  values (v_room_id, v_user_id, v_display_name);

  return query select v_room_id, v_room_code;
end;
$fn$;

revoke all on function public.create_nerdlyy_arena_room(text, integer) from public, anon;
grant execute on function public.create_nerdlyy_arena_room(text, integer) to authenticated;

create or replace function public.join_nerdlyy_arena_room(p_room_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_room public.nerdlyy_arena_rooms;
  v_display_name text;
  v_member_exists boolean;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Fa-f0-9]{12}$' then
    raise exception 'invalid room code' using errcode = '22023';
  end if;

  select * into v_room
  from public.nerdlyy_arena_rooms r
  where r.room_code = upper(p_room_code)
  for update;

  if not found or v_room.status <> 'waiting' then
    raise exception 'room not found or no longer accepting players' using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.nerdlyy_arena_members m
    where m.room_id = v_room.id and m.user_id = v_user_id and m.state = 'active'
  ) into v_member_exists;

  if not v_member_exists and (
    select count(*) from public.nerdlyy_arena_members m
    where m.room_id = v_room.id and m.state = 'active'
  ) >= v_room.max_players then
    raise exception 'room is full' using errcode = '23514';
  end if;

  select coalesce(
    nullif(left(regexp_replace(btrim(p.display_name), '[[:cntrl:]]', '', 'g'), 80), ''),
    nullif(left(regexp_replace(btrim(auth.jwt() -> 'user_metadata' ->> 'full_name'), '[[:cntrl:]]', '', 'g'), 80), ''),
    nullif(left(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), 80), ''),
    'Learner'
  ) into v_display_name
  from (select 1) seed
  left join public.nerdlyy_profiles p on p.user_id = v_user_id;

  insert into public.nerdlyy_arena_members (room_id, user_id, display_name, state)
  values (v_room.id, v_user_id, v_display_name, 'active')
  on conflict (room_id, user_id) do update
    set state = 'active', display_name = excluded.display_name;

  return v_room.id;
end;
$fn$;

revoke all on function public.join_nerdlyy_arena_room(text) from public, anon;
grant execute on function public.join_nerdlyy_arena_room(text) to authenticated;

create or replace function public.start_nerdlyy_arena_room(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_room public.nerdlyy_arena_rooms;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;

  select * into v_room
  from public.nerdlyy_arena_rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.created_by <> auth.uid() then
    raise exception 'room owner required' using errcode = '42501';
  end if;
  if v_room.status = 'active' then return true; end if;
  if v_room.status <> 'waiting' then
    raise exception 'room cannot be started' using errcode = '23514';
  end if;

  select count(*) into v_count
  from public.nerdlyy_arena_members m
  where m.room_id = p_room_id and m.state = 'active';

  if v_count < 2 then
    raise exception 'at least two players are required' using errcode = '23514';
  end if;

  update public.nerdlyy_arena_rooms
  set status = 'active', started_at = now()
  where id = p_room_id;

  return true;
end;
$fn$;

revoke all on function public.start_nerdlyy_arena_room(uuid) from public, anon;
grant execute on function public.start_nerdlyy_arena_room(uuid) to authenticated;

create or replace function public.submit_nerdlyy_arena_solution(
  p_room_id uuid,
  p_source_code text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_round integer;
  v_status text;
  v_submission_id uuid;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
  if p_source_code is null or char_length(p_source_code) not between 1 and 16000 then
    raise exception 'source code must contain 1 to 16000 characters' using errcode = '22023';
  end if;

  select r.round_number, r.status into v_round, v_status
  from public.nerdlyy_arena_rooms r
  join public.nerdlyy_arena_members m on m.room_id = r.id
  where r.id = p_room_id and m.user_id = v_user_id and m.state = 'active'
  for update of r;

  if not found or v_status <> 'active' then
    raise exception 'active room membership required' using errcode = '42501';
  end if;

  insert into public.nerdlyy_arena_submissions
    (room_id, user_id, round_number, judge_status, passed_tests, total_tests, execution_ms, submitted_at)
  values
    (p_room_id, v_user_id, v_round, 'pending', null, null, null, now())
  on conflict (room_id, user_id, round_number) do update set
    judge_status = 'pending',
    passed_tests = null,
    total_tests = null,
    execution_ms = null,
    submitted_at = now()
  returning id into v_submission_id;

  insert into public.nerdlyy_arena_submission_code
    (submission_id, room_id, user_id, source_code, created_at)
  values
    (v_submission_id, p_room_id, v_user_id, p_source_code, now())
  on conflict (submission_id) do update set
    source_code = excluded.source_code,
    created_at = now();

  return v_submission_id;
end;
$fn$;

revoke all on function public.submit_nerdlyy_arena_solution(uuid, text) from public, anon;
grant execute on function public.submit_nerdlyy_arena_solution(uuid, text) to authenticated;

-- Realtime publishes only the minimum room state needed by authenticated members.
do $fn$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'nerdlyy_arena_rooms') then
      alter publication supabase_realtime add table public.nerdlyy_arena_rooms;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'nerdlyy_arena_members') then
      alter publication supabase_realtime add table public.nerdlyy_arena_members;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'nerdlyy_arena_submissions') then
      alter publication supabase_realtime add table public.nerdlyy_arena_submissions;
    end if;
  end if;
end;
$fn$;
