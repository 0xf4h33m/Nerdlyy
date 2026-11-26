-- Public lobby metadata for the preserved classic Arena.
-- Match traffic is sent over Supabase Realtime broadcasts, never through this table.
-- Guests may create/join rooms by code; only an authenticated Nerdlyy learner
-- can publish a room into the browsable public lobby.

create table if not exists public.nerdlyy_classic_arena_rooms (
  room_code text primary key check (room_code ~ '^[A-Z0-9]{6}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null check (char_length(host_name) between 1 and 16),
  title text not null default 'Arena match' check (char_length(title) between 1 and 80),
  mode text not null check (mode in ('race', 'golf', 'hp', 'royale')),
  difficulty text not null check (difficulty in ('starter', 'easy', 'medium', 'hard')),
  rounds smallint not null check (rounds in (1, 3, 5)),
  time_limit smallint not null check (time_limit in (0, 2, 5, 10)),
  stake integer not null default 0 check (stake in (0, 10, 25, 50)),
  max_players smallint not null check (max_players in (2, 3, 4, 6, 8)),
  players smallint not null default 1 check (players between 1 and 8),
  visibility text not null check (visibility in ('public', 'private')),
  status text not null default 'open' check (status in ('open', 'active', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists nerdlyy_classic_arena_lobby
  on public.nerdlyy_classic_arena_rooms (updated_at desc)
  where visibility = 'public' and status = 'open';

alter table public.nerdlyy_classic_arena_rooms enable row level security;
revoke all on public.nerdlyy_classic_arena_rooms from public, anon, authenticated;

create or replace function public.register_nerdlyy_classic_arena_room(
  p_room_code text,
  p_host_name text,
  p_title text,
  p_mode text,
  p_difficulty text,
  p_rounds integer,
  p_time_limit integer,
  p_stake integer,
  p_max_players integer,
  p_visibility text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'sign in to publish a room in the public lobby' using errcode = '42501';
  end if;

  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_host_name is null or char_length(btrim(p_host_name)) not between 1 and 16
    or p_title is null or char_length(btrim(p_title)) not between 1 and 80
    or p_mode not in ('race', 'golf', 'hp', 'royale')
    or p_difficulty not in ('starter', 'easy', 'medium', 'hard')
    or p_rounds not in (1, 3, 5)
    or p_time_limit not in (0, 2, 5, 10)
    or p_stake not in (0, 10, 25, 50)
    or p_max_players not in (2, 3, 4, 6, 8)
    or p_visibility not in ('public', 'private') then
    raise exception 'invalid classic Arena room settings' using errcode = '22023';
  end if;

  insert into public.nerdlyy_classic_arena_rooms (
    room_code, host_id, host_name, title, mode, difficulty,
    rounds, time_limit, stake, max_players, players, visibility, status
  ) values (
    p_room_code, v_user_id, btrim(p_host_name), btrim(p_title), p_mode, p_difficulty,
    p_rounds, p_time_limit, p_stake, p_max_players, 1, p_visibility, 'open'
  )
  on conflict (room_code) do update set
    host_name = excluded.host_name,
    title = excluded.title,
    mode = excluded.mode,
    difficulty = excluded.difficulty,
    rounds = excluded.rounds,
    time_limit = excluded.time_limit,
    stake = excluded.stake,
    max_players = excluded.max_players,
    players = 1,
    visibility = excluded.visibility,
    status = 'open',
    updated_at = now()
  where public.nerdlyy_classic_arena_rooms.host_id = v_user_id;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    raise exception 'room code is already in use' using errcode = '23505';
  end if;

  return true;
end;
$function$;

create or replace function public.heartbeat_nerdlyy_classic_arena_room(
  p_room_code text,
  p_players integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'authenticated room host required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_players is null or p_players not between 1 and 8 then
    raise exception 'invalid room heartbeat' using errcode = '22023';
  end if;

  update public.nerdlyy_classic_arena_rooms
  set players = least(p_players, max_players),
      updated_at = now()
  where room_code = p_room_code and host_id = v_user_id and status <> 'closed';

  if not found then
    raise exception 'room not found or not owned by this account' using errcode = '42501';
  end if;
  return true;
end;
$function$;

create or replace function public.close_nerdlyy_classic_arena_room(p_room_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'authenticated room host required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid room code' using errcode = '22023';
  end if;

  update public.nerdlyy_classic_arena_rooms
  set status = 'closed', updated_at = now()
  where room_code = p_room_code and host_id = v_user_id;

  if not found then
    raise exception 'room not found or not owned by this account' using errcode = '42501';
  end if;
  return true;
end;
$function$;

create or replace function public.list_nerdlyy_classic_arena_rooms()
returns table (
  code text,
  host_name text,
  title text,
  mode text,
  difficulty text,
  rounds smallint,
  stake integer,
  players smallint,
  max_players smallint,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'sign in to browse public rooms' using errcode = '42501';
  end if;

  return query
  select r.room_code, r.host_name, r.title, r.mode, r.difficulty,
         r.rounds, r.stake, r.players, r.max_players, r.updated_at
  from public.nerdlyy_classic_arena_rooms as r
  where r.visibility = 'public'
    and r.status = 'open'
    and r.updated_at >= now() - interval '5 minutes'
  order by r.updated_at desc
  limit 12;
end;
$function$;

revoke all on function public.register_nerdlyy_classic_arena_room(text, text, text, text, text, integer, integer, integer, integer, text) from public, anon;
revoke all on function public.heartbeat_nerdlyy_classic_arena_room(text, integer) from public, anon;
revoke all on function public.close_nerdlyy_classic_arena_room(text) from public, anon;
revoke all on function public.list_nerdlyy_classic_arena_rooms() from public, anon;

grant execute on function public.register_nerdlyy_classic_arena_room(text, text, text, text, text, integer, integer, integer, integer, text) to authenticated;
grant execute on function public.heartbeat_nerdlyy_classic_arena_room(text, integer) to authenticated;
grant execute on function public.close_nerdlyy_classic_arena_room(text) to authenticated;
grant execute on function public.list_nerdlyy_classic_arena_rooms() to authenticated;
