-- Replace client-asserted Classic Arena identity with authenticated, server-bound
-- membership and a private event log. Clients never write directly to these tables.

alter table public.nerdlyy_classic_arena_rooms
  add column if not exists round_number integer not null default 0
    check (round_number between 0 and 100),
  add column if not exists round_live boolean not null default false,
  add column if not exists match_over boolean not null default false;

create table if not exists public.nerdlyy_classic_arena_members (
  room_code text not null
    references public.nerdlyy_classic_arena_rooms(room_code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  peer_id text not null check (peer_id ~ '^p[a-f0-9]{12}$'),
  display_name text not null check (char_length(display_name) between 1 and 16),
  avatar_url text,
  state text not null default 'active'
    check (state in ('active', 'left', 'kicked')),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (room_code, user_id),
  unique (room_code, peer_id)
);

create index if not exists nerdlyy_classic_arena_members_active
  on public.nerdlyy_classic_arena_members (room_code, last_seen_at desc)
  where state = 'active';

create table if not exists public.nerdlyy_classic_arena_events (
  seq bigint generated always as identity primary key,
  room_code text not null
    references public.nerdlyy_classic_arena_rooms(room_code) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  sender_peer_id text not null,
  sender_name text not null,
  sender_avatar text,
  sender_is_host boolean not null,
  event_type text not null,
  recipient_peer_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists nerdlyy_classic_arena_events_room_seq
  on public.nerdlyy_classic_arena_events (room_code, seq);

alter table public.nerdlyy_classic_arena_members enable row level security;
alter table public.nerdlyy_classic_arena_events enable row level security;
revoke all on public.nerdlyy_classic_arena_members from public, anon, authenticated;
revoke all on public.nerdlyy_classic_arena_events from public, anon, authenticated;
revoke all on sequence public.nerdlyy_classic_arena_events_seq_seq from public, anon, authenticated;

-- Re-registering a room code is allowed only for its existing owner. A fresh
-- match invalidates prior members and event history so old tabs cannot rejoin.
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
    raise exception 'sign in to create a Classic Arena room' using errcode = '42501';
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
    rounds, time_limit, stake, max_players, players, visibility, status,
    round_number, round_live, match_over
  ) values (
    p_room_code, v_user_id, btrim(p_host_name), btrim(p_title), p_mode, p_difficulty,
    p_rounds, p_time_limit, p_stake, p_max_players, 1, p_visibility, 'open',
    0, false, false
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
    updated_at = now(),
    round_number = 0,
    round_live = false,
    match_over = false
  where public.nerdlyy_classic_arena_rooms.host_id = v_user_id;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    raise exception 'room code is already in use' using errcode = '23505';
  end if;

  delete from public.nerdlyy_classic_arena_events where room_code = p_room_code;
  delete from public.nerdlyy_classic_arena_members where room_code = p_room_code;
  return true;
end;
$function$;

create or replace function public.join_nerdlyy_classic_arena_room(
  p_room_code text,
  p_display_name text,
  p_avatar_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_member public.nerdlyy_classic_arena_members%rowtype;
  v_peer_id text;
  v_name text;
  v_avatar text;
  v_active integer;
  v_cursor bigint;
begin
  if v_user_id is null then
    raise exception 'sign in to join Classic Arena rooms' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 16 then
    raise exception 'invalid Classic Arena join details' using errcode = '22023';
  end if;

  select * into v_room
  from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code
  for update;

  if not found or v_room.status = 'closed' then
    raise exception 'room not found or already closed' using errcode = 'P0002';
  end if;

  select * into v_member
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id
  for update;

  if found and v_member.state = 'kicked' then
    raise exception 'you were removed from this room' using errcode = '42501';
  end if;

  select count(*)::integer into v_active
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code
    and state = 'active'
    and last_seen_at > now() - interval '45 seconds';

  if v_member.user_id is null and v_active >= v_room.max_players then
    raise exception 'room is full' using errcode = 'P0001';
  end if;

  v_peer_id := 'p' || pg_catalog.substr(pg_catalog.replace(v_user_id::text, '-', ''), 1, 12);
  v_name := pg_catalog.left(pg_catalog.btrim(p_display_name), 16);
  v_avatar := case
    when p_avatar_url ~ '^https://' then pg_catalog.left(p_avatar_url, 400)
    else null
  end;

  insert into public.nerdlyy_classic_arena_members (
    room_code, user_id, peer_id, display_name, avatar_url, state, joined_at, last_seen_at
  ) values (
    p_room_code, v_user_id, v_peer_id, v_name, v_avatar, 'active', now(), now()
  )
  on conflict (room_code, user_id) do update set
    peer_id = excluded.peer_id,
    display_name = excluded.display_name,
    avatar_url = excluded.avatar_url,
    state = 'active',
    last_seen_at = now();

  update public.nerdlyy_classic_arena_rooms
  set players = (
        select count(*)::smallint
        from public.nerdlyy_classic_arena_members
        where room_code = p_room_code
          and state = 'active'
          and last_seen_at > now() - interval '45 seconds'
      ),
      updated_at = now()
  where room_code = p_room_code;

  select coalesce(max(seq), 0) into v_cursor
  from public.nerdlyy_classic_arena_events where room_code = p_room_code;

  return pg_catalog.jsonb_build_object(
    'peerId', v_peer_id,
    'isHost', v_room.host_id = v_user_id,
    'hostPeerId', (
      select m.peer_id from public.nerdlyy_classic_arena_members m
      where m.room_code = p_room_code and m.user_id = v_room.host_id
    ),
    'cursor', v_cursor,
    'maxPlayers', v_room.max_players
  );
end;
$function$;

create or replace function public.publish_nerdlyy_classic_arena_event(
  p_room_code text,
  p_event_type text,
  p_payload jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_member public.nerdlyy_classic_arena_members%rowtype;
  v_peer_id text;
  v_payload jsonb;
  v_safe jsonb;
  v_recipient text := null;
  v_target text;
  v_round integer;
  v_recent integer;
  v_seq bigint;
begin
  if v_user_id is null then
    raise exception 'sign in to send Classic Arena events' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_event_type is null or p_event_type not in (
      'bye', 'chat', 'eliminate', 'hello', 'kick', 'match-end', 'ping',
      'react', 'reset', 'reveal', 'room-close', 'round-end', 'start',
      'submit', 'sync', 'sync-request'
    )
    or p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object'
    or pg_catalog.octet_length(p_payload::text) > 24000 then
    raise exception 'invalid Classic Arena event' using errcode = '22023';
  end if;
  if p_event_type = 'host-change' then
    raise exception 'host transfer is server-managed and cannot be client-broadcast' using errcode = '42501';
  end if;

  select * into v_room
  from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code
  for update;
  if not found then
    raise exception 'room not found' using errcode = 'P0002';
  end if;

  select * into v_member
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id
  for update;
  if not found or v_member.state <> 'active' then
    raise exception 'active room membership required' using errcode = '42501';
  end if;
  v_peer_id := v_member.peer_id;

  select count(*)::integer into v_recent
  from public.nerdlyy_classic_arena_events
  where room_code = p_room_code
    and sender_user_id = v_user_id
    and created_at > now() - interval '5 seconds';
  if v_recent >= 30 then
    raise exception 'Arena event rate limit exceeded' using errcode = '57014';
  end if;

  if p_event_type in (
    'start', 'kick', 'eliminate', 'reset', 'sync', 'round-end',
    'match-end', 'room-close'
  ) and v_room.host_id <> v_user_id then
    raise exception 'room owner privileges required' using errcode = '42501';
  end if;

  if v_room.status = 'closed' and p_event_type not in ('bye') then
    raise exception 'room is closed' using errcode = 'P0001';
  end if;

  -- Never accept sender identity, host claims, admin claims or payout from a client.
  v_payload := p_payload - array[
    'from', 'name', 'ava', 'host', 'adm', 'admin', 'isAdmin',
    'isHost', 'peerId', 'senderId', 'payout', 'xp', 'amount'
  ]::text[];

  case p_event_type
    when 'start' then
      if pg_catalog.jsonb_typeof(v_payload->'settings') <> 'object'
        or pg_catalog.jsonb_typeof(v_payload->'challenge') <> 'object'
        or v_payload->'settings'->>'mode' <> v_room.mode
        or (v_payload->'settings'->>'rounds')::integer <> v_room.rounds
        or (v_payload->>'round')::integer <> v_room.round_number + 1
        or v_room.round_live then
        raise exception 'invalid or out-of-sequence round start' using errcode = '22023';
      end if;
      v_round := (v_payload->>'round')::integer;
      update public.nerdlyy_classic_arena_rooms
      set status = 'active', round_number = v_round,
          round_live = true, match_over = false, updated_at = now()
      where room_code = p_room_code;

    when 'submit' then
      if not v_room.round_live
        or pg_catalog.jsonb_typeof(v_payload->'submission') <> 'object'
        or pg_catalog.jsonb_typeof(v_payload->'submission'->'passed') <> 'number'
        or pg_catalog.jsonb_typeof(v_payload->'submission'->'total') <> 'number'
        or (v_payload->'submission'->>'total')::numeric < 1
        or (v_payload->'submission'->>'total')::numeric > 1000
        or (v_payload->'submission'->>'passed')::numeric < 0
        or (v_payload->'submission'->>'passed')::numeric > (v_payload->'submission'->>'total')::numeric then
        raise exception 'invalid submission for the current round' using errcode = '22023';
      end if;
      v_payload := pg_catalog.jsonb_build_object(
        'submission',
        pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
          'passed', pg_catalog.floor((v_payload->'submission'->>'passed')::numeric),
          'total', pg_catalog.floor((v_payload->'submission'->>'total')::numeric),
          'chars', case when pg_catalog.jsonb_typeof(v_payload->'submission'->'chars') = 'number'
            then greatest(0, least(100000, pg_catalog.floor((v_payload->'submission'->>'chars')::numeric))) else 0 end,
          'timeMs', case when pg_catalog.jsonb_typeof(v_payload->'submission'->'timeMs') = 'number'
            then greatest(0, least(86400000, pg_catalog.floor((v_payload->'submission'->>'timeMs')::numeric))) else 0 end,
          'done', (v_payload->'submission'->>'passed')::numeric = (v_payload->'submission'->>'total')::numeric,
          'hp', case when pg_catalog.jsonb_typeof(v_payload->'submission'->'hp') = 'number'
            then greatest(0, least(10, pg_catalog.floor((v_payload->'submission'->>'hp')::numeric))) else null end,
          'eliminated', case when pg_catalog.jsonb_typeof(v_payload->'submission'->'hp') = 'number'
            then (v_payload->'submission'->>'hp')::numeric <= 0 else false end
        ))
      );

    when 'chat' then
      if pg_catalog.jsonb_typeof(v_payload->'text') <> 'string'
        or pg_catalog.char_length(v_payload->>'text') < 1
        or pg_catalog.char_length(v_payload->>'text') > 200 then
        raise exception 'invalid Arena chat message' using errcode = '22023';
      end if;
      v_payload := pg_catalog.jsonb_build_object(
        'text', pg_catalog.left(v_payload->>'text', 200),
        'mid', pg_catalog.left(coalesce(v_payload->>'mid', ''), 64)
      );

    when 'react' then
      if v_payload->>'emote' not in ('👍', '❤️', '😂', '🎉', '🔥', '👏')
        or pg_catalog.jsonb_typeof(v_payload->'on') <> 'boolean'
        or pg_catalog.char_length(coalesce(v_payload->>'mid', '')) > 64 then
        raise exception 'invalid Arena reaction' using errcode = '22023';
      end if;
      v_payload := pg_catalog.jsonb_build_object(
        'mid', coalesce(v_payload->>'mid', ''),
        'emote', v_payload->>'emote',
        'on', (v_payload->>'on')::boolean
      );

    when 'sync' then
      if v_payload ? 'to' then
        v_target := v_payload->>'to';
        if not exists (
          select 1 from public.nerdlyy_classic_arena_members
          where room_code = p_room_code and peer_id = v_target and state = 'active'
        ) then
          raise exception 'sync target is not an active room member' using errcode = '22023';
        end if;
        v_recipient := v_target;
      end if;

    when 'kick' then
      v_target := v_payload->>'id';
      if v_target is null or not exists (
        select 1 from public.nerdlyy_classic_arena_members
        where room_code = p_room_code and peer_id = v_target
          and state = 'active' and user_id <> v_room.host_id
      ) then
        raise exception 'kick target is not an active non-host member' using errcode = '22023';
      end if;
      update public.nerdlyy_classic_arena_members
      set state = 'kicked', last_seen_at = now()
      where room_code = p_room_code and peer_id = v_target;
      v_payload := pg_catalog.jsonb_build_object('id', v_target, 'by', v_member.display_name);

    when 'eliminate' then
      v_target := v_payload->>'id';
      if v_target is null or not exists (
        select 1 from public.nerdlyy_classic_arena_members
        where room_code = p_room_code and peer_id = v_target and state = 'active'
      ) then
        raise exception 'elimination target is not an active room member' using errcode = '22023';
      end if;
      v_payload := pg_catalog.jsonb_build_object(
        'id', v_target,
        'round', v_room.round_number
      );

    when 'round-end' then
      if not v_room.round_live
        or pg_catalog.jsonb_typeof(v_payload->'placements') <> 'array'
        or pg_catalog.jsonb_array_length(v_payload->'placements') > 8
        or (v_payload->>'round')::integer <> v_room.round_number then
        raise exception 'invalid or out-of-sequence round result' using errcode = '22023';
      end if;
      if v_payload->>'winnerId' is not null and v_payload->>'winnerId' <> ''
        and not exists (
          select 1 from public.nerdlyy_classic_arena_members
          where room_code = p_room_code and peer_id = v_payload->>'winnerId' and state = 'active'
        ) then
        raise exception 'round winner is not an active room member' using errcode = '22023';
      end if;
      if exists (
        select 1 from pg_catalog.jsonb_array_elements(v_payload->'placements') p
        where pg_catalog.jsonb_typeof(p.value) <> 'object'
          or pg_catalog.jsonb_typeof(p.value->'passed') <> 'number'
          or pg_catalog.jsonb_typeof(p.value->'total') <> 'number'
          or (p.value->>'total')::numeric < 1 or (p.value->>'total')::numeric > 1000
          or (p.value->>'passed')::numeric < 0 or (p.value->>'passed')::numeric > (p.value->>'total')::numeric
          or not exists (
            select 1 from public.nerdlyy_classic_arena_members m
            where m.room_code = p_room_code and m.peer_id = p.value->>'id' and m.state = 'active'
          )
      ) then
        raise exception 'round placements contain invalid members or scores' using errcode = '22023';
      end if;
      if pg_catalog.jsonb_typeof(v_payload->'scores') = 'object' and exists (
        select 1
        from pg_catalog.jsonb_each(v_payload->'scores') as score_entry(key, value)
        where pg_catalog.jsonb_typeof(score_entry.value) <> 'number'
          or not exists (
            select 1 from public.nerdlyy_classic_arena_members m
            where m.room_code = p_room_code and m.peer_id = score_entry.key and m.state = 'active'
          )
      ) then
        raise exception 'round score map contains invalid members or values' using errcode = '22023';
      end if;
      if pg_catalog.jsonb_typeof(v_payload->'streaks') = 'object' and exists (
        select 1
        from pg_catalog.jsonb_each(v_payload->'streaks') as streak_entry(key, value)
        where pg_catalog.jsonb_typeof(streak_entry.value) <> 'number'
          or not exists (
            select 1 from public.nerdlyy_classic_arena_members m
            where m.room_code = p_room_code and m.peer_id = streak_entry.key and m.state = 'active'
          )
      ) then
        raise exception 'round streak map contains invalid members or values' using errcode = '22023';
      end if;
      v_payload := v_payload || pg_catalog.jsonb_build_object(
        'placements', (
          select coalesce(pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'id', m.peer_id, 'name', m.display_name,
              'passed', greatest(0, least(1000, pg_catalog.floor((p.value->>'passed')::numeric))),
              'total', greatest(1, least(1000, pg_catalog.floor((p.value->>'total')::numeric))),
              'chars', case when pg_catalog.jsonb_typeof(p.value->'chars') = 'number'
                then greatest(0, least(100000, pg_catalog.floor((p.value->>'chars')::numeric))) else 0 end,
              'timeMs', case when pg_catalog.jsonb_typeof(p.value->'timeMs') = 'number'
                then greatest(0, least(86400000, pg_catalog.floor((p.value->>'timeMs')::numeric))) else 0 end
            )
          ), '[]'::jsonb)
          from pg_catalog.jsonb_array_elements(v_payload->'placements') p
          join public.nerdlyy_classic_arena_members m
            on m.room_code = p_room_code and m.peer_id = p.value->>'id' and m.state = 'active'
        ),
        'scores', case when pg_catalog.jsonb_typeof(v_payload->'scores') = 'object'
          then v_payload->'scores' else '{}'::jsonb end
      );
      update public.nerdlyy_classic_arena_rooms
      set round_live = false, updated_at = now()
      where room_code = p_room_code;

    when 'match-end' then
      if v_room.round_live or v_room.round_number = 0 then
        raise exception 'match cannot end before the current round is complete' using errcode = '22023';
      end if;
      if pg_catalog.jsonb_typeof(v_payload->'winners') <> 'array'
        or pg_catalog.jsonb_array_length(v_payload->'winners') > 8
        or exists (
          select 1 from pg_catalog.jsonb_array_elements_text(v_payload->'winners') w
          where not exists (
            select 1 from public.nerdlyy_classic_arena_members m
            where m.room_code = p_room_code and m.peer_id = w.value and m.state = 'active'
          )
        ) then
        raise exception 'match winners must be active room members' using errcode = '22023';
      end if;
      if pg_catalog.jsonb_typeof(v_payload->'scores') = 'object' and exists (
        select 1
        from pg_catalog.jsonb_each(v_payload->'scores') as score_entry(key, value)
        where pg_catalog.jsonb_typeof(score_entry.value) <> 'number'
          or not exists (
            select 1 from public.nerdlyy_classic_arena_members m
            where m.room_code = p_room_code and m.peer_id = score_entry.key and m.state = 'active'
          )
      ) then
        raise exception 'match score map contains invalid members or values' using errcode = '22023';
      end if;
      -- Client-created payouts are always discarded. XP remains disabled until
      -- judging and award calculation run in a trusted server-side judge.
      v_payload := pg_catalog.jsonb_build_object(
        'winners', v_payload->'winners',
        'scores', case when pg_catalog.jsonb_typeof(v_payload->'scores') = 'object'
          then v_payload->'scores' else '{}'::jsonb end
      );
      update public.nerdlyy_classic_arena_rooms
      set match_over = true, updated_at = now()
      where room_code = p_room_code;

    when 'reset' then
      update public.nerdlyy_classic_arena_rooms
      set round_number = 0, round_live = false, match_over = false, updated_at = now()
      where room_code = p_room_code;

    when 'room-close' then
      v_payload := pg_catalog.jsonb_build_object(
        'reason', pg_catalog.left(coalesce(v_payload->>'reason', 'The host closed the room.'), 140)
      );
      update public.nerdlyy_classic_arena_rooms
      set status = 'closed', round_live = false, updated_at = now()
      where room_code = p_room_code;

    when 'bye' then
      update public.nerdlyy_classic_arena_members
      set state = 'left', last_seen_at = now()
      where room_code = p_room_code and user_id = v_user_id;
      if v_room.host_id = v_user_id then
        update public.nerdlyy_classic_arena_rooms
        set status = 'closed', round_live = false, updated_at = now()
        where room_code = p_room_code;
      end if;

    when 'reveal' then
      if v_room.round_live
        or pg_catalog.jsonb_typeof(v_payload->'code') <> 'string'
        or pg_catalog.char_length(v_payload->>'code') > 8000
        or (v_payload->>'round')::integer <> v_room.round_number then
        raise exception 'invalid winner reveal' using errcode = '22023';
      end if;
      v_payload := pg_catalog.jsonb_build_object(
        'round', v_room.round_number,
        'code', v_payload->>'code'
      );

    when 'ping' then
      v_payload := '{}'::jsonb;

    when 'hello' then
      v_payload := '{}'::jsonb;

    when 'sync-request' then
      v_payload := '{}'::jsonb;

    else
      null;
  end case;

  update public.nerdlyy_classic_arena_members
  set last_seen_at = now()
  where room_code = p_room_code and user_id = v_user_id
    and p_event_type not in ('bye', 'kick');

  if p_event_type = 'ping' then
    update public.nerdlyy_classic_arena_rooms
    set updated_at = now(),
        players = (
          select count(*)::smallint
          from public.nerdlyy_classic_arena_members
          where room_code = p_room_code and state = 'active'
            and last_seen_at > now() - interval '45 seconds'
        )
    where room_code = p_room_code and status <> 'closed';
  end if;

  insert into public.nerdlyy_classic_arena_events (
    room_code, sender_user_id, sender_peer_id, sender_name, sender_avatar,
    sender_is_host, event_type, recipient_peer_id, payload
  ) values (
    p_room_code, v_user_id, v_member.peer_id, v_member.display_name,
    v_member.avatar_url, v_room.host_id = v_user_id, p_event_type,
    v_recipient,
    v_payload || pg_catalog.jsonb_build_object(
      't', p_event_type,
      'from', v_member.peer_id,
      'name', v_member.display_name,
      'ava', coalesce(v_member.avatar_url, ''),
      'host', v_room.host_id = v_user_id
    )
  )
  returning seq into v_seq;

  if p_event_type in ('bye', 'kick', 'room-close') then
    update public.nerdlyy_classic_arena_rooms
    set players = (
      select count(*)::smallint
      from public.nerdlyy_classic_arena_members
      where room_code = p_room_code and state = 'active'
        and last_seen_at > now() - interval '45 seconds'
    )
    where room_code = p_room_code;
  end if;

  -- Bound event retention for room codes that are repeatedly reused.
  delete from public.nerdlyy_classic_arena_events
  where room_code = p_room_code and created_at < now() - interval '2 days';

  return v_seq;
end;
$function$;

create or replace function public.read_nerdlyy_classic_arena_events(
  p_room_code text,
  p_after bigint default 0,
  p_limit integer default 200
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_member public.nerdlyy_classic_arena_members%rowtype;
  v_events jsonb;
  v_cursor bigint;
begin
  if v_user_id is null then
    raise exception 'sign in to read Classic Arena events' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid room code' using errcode = '22023';
  end if;

  select * into v_room
  from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code
  for update;
  if not found then
    raise exception 'room not found' using errcode = 'P0002';
  end if;

  select * into v_member
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id;
  if not found then
    raise exception 'room membership required' using errcode = '42501';
  end if;

  if v_member.state = 'active' and v_room.status <> 'closed' then
    if not exists (
      select 1 from public.nerdlyy_classic_arena_members host_member
      where host_member.room_code = p_room_code
        and host_member.user_id = v_room.host_id
        and host_member.state = 'active'
        and host_member.last_seen_at > now() - interval '45 seconds'
    ) then
      update public.nerdlyy_classic_arena_rooms
      set status = 'closed', round_live = false, updated_at = now()
      where room_code = p_room_code;
      v_room.status := 'closed';
    end if;
  end if;

  if v_member.state = 'kicked' then
    return pg_catalog.jsonb_build_object('events', '[]'::jsonb, 'cursor', coalesce(p_after, 0), 'kicked', true, 'closed', true);
  end if;
  if v_member.state = 'left' then
    return pg_catalog.jsonb_build_object('events', '[]'::jsonb, 'cursor', coalesce(p_after, 0), 'left', true, 'closed', true);
  end if;

  with batch as (
    select e.*
    from public.nerdlyy_classic_arena_events e
    where e.room_code = p_room_code and e.seq > greatest(coalesce(p_after, 0), 0)
    order by e.seq
    limit greatest(1, least(coalesce(p_limit, 200), 250))
  )
  select
    coalesce(pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'seq', b.seq,
        'message', b.payload || pg_catalog.jsonb_build_object(
          't', b.event_type,
          'from', b.sender_peer_id,
          'name', b.sender_name,
          'ava', coalesce(b.sender_avatar, ''),
          'host', b.sender_is_host
        )
      ) order by b.seq
    ) filter (where b.recipient_peer_id is null or b.recipient_peer_id = v_member.peer_id), '[]'::jsonb),
    coalesce(max(b.seq), greatest(coalesce(p_after, 0), 0))
  into v_events, v_cursor
  from batch b;

  return pg_catalog.jsonb_build_object(
    'events', v_events,
    'cursor', v_cursor,
    'kicked', false,
    'closed', v_room.status = 'closed'
  );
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
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid room heartbeat' using errcode = '22023';
  end if;

  update public.nerdlyy_classic_arena_rooms r
  set players = (
        select count(*)::smallint
        from public.nerdlyy_classic_arena_members m
        where m.room_code = r.room_code and m.state = 'active'
          and m.last_seen_at > now() - interval '45 seconds'
      ),
      updated_at = now()
  where r.room_code = p_room_code
    and r.host_id = v_user_id
    and r.status <> 'closed';

  if not found then
    raise exception 'room not found or not owned by this account' using errcode = '42501';
  end if;
  return true;
end;
$function$;

revoke all on function public.join_nerdlyy_classic_arena_room(text, text, text) from public, anon;
revoke all on function public.publish_nerdlyy_classic_arena_event(text, text, jsonb) from public, anon;
revoke all on function public.read_nerdlyy_classic_arena_events(text, bigint, integer) from public, anon;

grant execute on function public.join_nerdlyy_classic_arena_room(text, text, text) to authenticated;
grant execute on function public.publish_nerdlyy_classic_arena_event(text, text, jsonb) to authenticated;
grant execute on function public.read_nerdlyy_classic_arena_events(text, bigint, integer) to authenticated;

revoke all on function public.register_nerdlyy_classic_arena_room(text, text, text, text, text, integer, integer, integer, integer, text) from public, anon;
grant execute on function public.register_nerdlyy_classic_arena_room(text, text, text, text, text, integer, integer, integer, integer, text) to authenticated;
