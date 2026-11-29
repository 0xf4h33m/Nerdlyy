-- Server-authoritative Classic Arena: browser clients may request actions, but
-- only a trusted judge can record test results and SQL derives round outcomes.

alter table public.nerdlyy_classic_arena_rooms
  add column if not exists current_challenge_id text,
  add column if not exists current_test_count smallint,
  add column if not exists round_started_at timestamptz,
  add column if not exists round_deadline_at timestamptz,
  add column if not exists room_scores jsonb not null default '{}'::jsonb,
  add column if not exists room_streaks jsonb not null default '{}'::jsonb,
  add column if not exists eliminated_peers text[] not null default '{}'::text[];

-- Old client-authoritative rounds cannot be resumed safely under the new trust model.
update public.nerdlyy_classic_arena_rooms
set status='open', round_number=0, round_live=false, match_over=false,
    current_challenge_id=null, current_test_count=null,
    round_started_at=null, round_deadline_at=null,
    room_scores='{}'::jsonb, room_streaks='{}'::jsonb, eliminated_peers='{}'::text[],
    updated_at=now()
where status <> 'closed';

delete from public.nerdlyy_classic_arena_events
where event_type in ('state','submit','round-end','match-end','start','rematch');

create table if not exists public.nerdlyy_classic_arena_submissions (
  room_code text not null references public.nerdlyy_classic_arena_rooms(room_code) on delete cascade,
  round_number integer not null check (round_number between 1 and 100),
  user_id uuid not null references auth.users(id) on delete cascade,
  peer_id text not null,
  display_name text not null,
  passed smallint not null check (passed between 0 and 8),
  total smallint not null check (total between 1 and 8),
  chars integer not null check (chars between 1 and 20000),
  time_ms integer not null check (time_ms between 0 and 86400000),
  hp smallint not null default 3 check (hp between 0 and 3),
  done boolean not null default false,
  eliminated boolean not null default false,
  judged_at timestamptz not null default clock_timestamp(),
  primary key (room_code, round_number, user_id),
  check (passed <= total)
);

create index if not exists nerdlyy_classic_arena_submissions_round
  on public.nerdlyy_classic_arena_submissions(room_code, round_number, judged_at);

alter table public.nerdlyy_classic_arena_submissions enable row level security;
revoke all on public.nerdlyy_classic_arena_submissions from public, anon, authenticated;

create table if not exists public.nerdlyy_classic_arena_judge_requests (
  id bigint generated always as identity primary key,
  room_code text not null references public.nerdlyy_classic_arena_rooms(room_code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  round_number integer not null,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists nerdlyy_classic_arena_judge_requests_window
  on public.nerdlyy_classic_arena_judge_requests(room_code,user_id,created_at desc);
alter table public.nerdlyy_classic_arena_judge_requests enable row level security;
revoke all on public.nerdlyy_classic_arena_judge_requests from public,anon,authenticated;

create or replace function public.reserve_nerdlyy_classic_arena_judge_request(
  p_room_code text,
  p_user_id uuid,
  p_challenge_id text,
  p_round integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_member public.nerdlyy_classic_arena_members%rowtype;
  v_now timestamptz := clock_timestamp();
  v_recent integer;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'trusted Arena judge required' using errcode='42501';
  end if;
  if p_user_id is null or p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_challenge_id is null or p_round is null then
    raise exception 'invalid Arena judge reservation' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_room_code || ':' || p_user_id::text, 0)
  );
  select * into v_room from public.nerdlyy_classic_arena_rooms
  where room_code=p_room_code;
  if not found or v_room.status='closed' or not v_room.round_live
    or v_room.round_number<>p_round or v_room.current_challenge_id<>p_challenge_id
    or (v_room.round_deadline_at is not null and v_room.round_deadline_at<=v_now) then
    raise exception 'Arena round is no longer accepting submissions' using errcode='P0001';
  end if;
  select * into v_member from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and user_id=p_user_id and state='active';
  if not found or (v_room.mode='royale' and v_member.peer_id=any(v_room.eliminated_peers)) then
    raise exception 'active Arena membership required' using errcode='42501';
  end if;
  delete from public.nerdlyy_classic_arena_judge_requests
  where room_code=p_room_code and user_id=p_user_id and created_at<v_now-interval '1 minute';
  select count(*)::integer into v_recent
  from public.nerdlyy_classic_arena_judge_requests
  where room_code=p_room_code and user_id=p_user_id and created_at>v_now-interval '10 seconds';
  if v_recent>=5 then
    raise exception 'Arena judge rate limit exceeded (5 submissions per 10 seconds)' using errcode='57014';
  end if;
  insert into public.nerdlyy_classic_arena_judge_requests(room_code,user_id,round_number,created_at)
  values(p_room_code,p_user_id,p_round,v_now);
  return pg_catalog.jsonb_build_object('ok',true,'remaining',4-v_recent);
end;
$function$;

-- A room's start event is written by a database transition, not a browser
-- broadcast. The challenge ID is later resolved against the private server bank.
create or replace function public.start_nerdlyy_classic_arena_round(
  p_user_id uuid,
  p_room_code text,
  p_challenge_id text,
  p_test_count integer,
  p_reset_match boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := p_user_id;
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_host public.nerdlyy_classic_arena_members%rowtype;
  v_round integer;
  v_started timestamptz := clock_timestamp();
  v_deadline timestamptz;
  v_settings jsonb;
  v_players jsonb;
  v_payload jsonb;
  v_seq bigint;
begin
  if coalesce(auth.role(), '') <> 'service_role' or v_user_id is null then
    raise exception 'trusted Arena command service required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_challenge_id is null or p_challenge_id !~ '^[a-z0-9-]{1,64}$'
    or p_test_count is null or p_test_count not between 1 and 8 then
    raise exception 'invalid Arena round details' using errcode = '22023';
  end if;

  select * into v_room
  from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code
  for update;
  if not found or v_room.status = 'closed' then
    raise exception 'Arena room not found or closed' using errcode = 'P0002';
  end if;
  if v_room.host_id <> v_user_id then
    raise exception 'only the room host can start a round' using errcode = '42501';
  end if;
  select * into v_host
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id and state = 'active';
  if not found then
    raise exception 'active host membership required' using errcode = '42501';
  end if;
  if v_room.round_live then
    raise exception 'the current round is still active' using errcode = 'P0001';
  end if;

  if p_reset_match then
    if not v_room.match_over then
      raise exception 'a rematch can start only after the previous match ends' using errcode = '22023';
    end if;
    v_round := 1;
    update public.nerdlyy_classic_arena_rooms
    set room_scores = '{}'::jsonb,
        room_streaks = '{}'::jsonb,
        eliminated_peers = '{}'::text[],
        match_over = false
    where room_code = p_room_code;
    delete from public.nerdlyy_classic_arena_submissions where room_code = p_room_code;
  else
    if v_room.match_over or v_room.round_number >= v_room.rounds then
      raise exception 'all configured rounds are complete' using errcode = '22023';
    end if;
    v_round := v_room.round_number + 1;
    if v_room.round_number = 0 then
      update public.nerdlyy_classic_arena_rooms
      set room_scores = '{}'::jsonb,
          room_streaks = '{}'::jsonb,
          eliminated_peers = '{}'::text[]
      where room_code = p_room_code;
      delete from public.nerdlyy_classic_arena_submissions where room_code = p_room_code;
    end if;
  end if;

  v_deadline := case when v_room.time_limit > 0
    then v_started + make_interval(mins => v_room.time_limit)
    else null end;
  v_settings := pg_catalog.jsonb_build_object(
    'mode', v_room.mode,
    'difficulty', v_room.difficulty,
    'topic', '',
    'rounds', v_room.rounds,
    'timeLimit', v_room.time_limit,
    'stake', v_room.stake,
    'visibility', v_room.visibility,
    'maxPlayers', v_room.max_players
  );
  select coalesce(pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'id', m.peer_id,
      'name', m.display_name,
      'host', m.user_id = v_room.host_id,
      'bot', false,
      'hp', 3,
      'eliminated', (not p_reset_match) and m.peer_id = any(v_room.eliminated_peers)
    ) order by m.joined_at, m.peer_id
  ), '[]'::jsonb)
  into v_players
  from public.nerdlyy_classic_arena_members m
  where m.room_code = p_room_code and m.state = 'active'
    and m.last_seen_at > v_started - interval '45 seconds';

  update public.nerdlyy_classic_arena_rooms
  set status = 'active', round_number = v_round,
      round_live = true, match_over = false,
      current_challenge_id = p_challenge_id,
      current_test_count = p_test_count,
      round_started_at = v_started,
      round_deadline_at = v_deadline,
      updated_at = v_started
  where room_code = p_room_code;

  v_payload := pg_catalog.jsonb_build_object(
    't', 'start', 'round', v_round, 'challengeId', p_challenge_id,
    'testCount', p_test_count, 'startedAt', v_started,
    'deadline', v_deadline, 'settings', v_settings, 'players', v_players,
    'scores', case when p_reset_match then '{}'::jsonb else coalesce(v_room.room_scores, '{}'::jsonb) end,
    'streaks', case when p_reset_match then '{}'::jsonb else coalesce(v_room.room_streaks, '{}'::jsonb) end
  );
  insert into public.nerdlyy_classic_arena_events (
    room_code, sender_user_id, sender_peer_id, sender_name, sender_avatar,
    sender_is_host, event_type, payload
  ) values (
    p_room_code, v_user_id, v_host.peer_id, v_host.display_name, v_host.avatar_url,
    true, 'start', v_payload
  ) returning seq into v_seq;

  return pg_catalog.jsonb_build_object(
    'ok', true, 'seq', v_seq, 'round', v_round,
    'startedAt', v_started, 'deadline', v_deadline,
    'challengeId', p_challenge_id, 'testCount', p_test_count
  );
end;
$function$;

-- Called only by the Supabase Edge Function after Judge0 has executed every
-- public and hidden test. Authenticated users cannot execute this RPC directly.
create or replace function public.record_nerdlyy_classic_arena_judged_submission(
  p_room_code text,
  p_user_id uuid,
  p_challenge_id text,
  p_passed integer,
  p_total integer,
  p_chars integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_member public.nerdlyy_classic_arena_members%rowtype;
  v_previous public.nerdlyy_classic_arena_submissions%rowtype;
  v_has_previous boolean := false;
  v_passed integer;
  v_chars integer;
  v_hp integer := 3;
  v_elapsed integer;
  v_done boolean;
  v_eliminated boolean := false;
  v_seq bigint;
  v_payload jsonb;
  v_recent integer;
  v_now timestamptz := clock_timestamp();
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'trusted Arena judge required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_user_id is null or p_challenge_id is null
    or p_passed is null or p_total is null or p_total not between 1 and 8
    or p_passed not between 0 and p_total
    or p_chars is null or p_chars not between 1 and 20000 then
    raise exception 'invalid judged Arena submission' using errcode = '22023';
  end if;

  select * into v_room from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code for update;
  if not found or v_room.status = 'closed' then
    raise exception 'Arena room not found or closed' using errcode = 'P0002';
  end if;
  if not v_room.round_live or v_room.current_challenge_id <> p_challenge_id
    or v_room.round_started_at is null or v_room.current_test_count <> p_total
    or (v_room.round_deadline_at is not null and v_now > v_room.round_deadline_at) then
    raise exception 'the Arena round is no longer accepting submissions' using errcode = 'P0001';
  end if;

  select * into v_member from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = p_user_id and state = 'active'
  for update;
  if not found or (v_room.mode = 'royale' and v_member.peer_id = any(v_room.eliminated_peers)) then
    raise exception 'active Arena membership required' using errcode = '42501';
  end if;
  select count(*)::integer into v_recent
  from public.nerdlyy_classic_arena_events
  where room_code = p_room_code and sender_user_id = p_user_id
    and event_type = 'submit' and created_at > v_now - interval '10 seconds';
  if v_recent >= 5 then
    raise exception 'Arena judge rate limit exceeded' using errcode = '57014';
  end if;

  select * into v_previous from public.nerdlyy_classic_arena_submissions
  where room_code = p_room_code and round_number = v_room.round_number and user_id = p_user_id
  for update;
  v_has_previous := found;
  if v_has_previous and v_previous.eliminated then
    raise exception 'this player has been eliminated from the current round' using errcode = '42501';
  end if;
  v_passed := p_passed;
  v_chars := p_chars;
  if v_has_previous and v_room.mode in ('race','hp','royale')
    and v_previous.done and v_previous.passed=v_previous.total then
    v_passed := v_previous.passed;
    v_chars := v_previous.chars;
    v_hp := v_previous.hp;
    v_done := true;
    v_elapsed := v_previous.time_ms;
  elsif v_room.mode = 'hp' then
    v_hp := case when v_has_previous then v_previous.hp else 3 end;
    if (not v_has_previous or not v_previous.done) and p_passed < p_total then
      v_hp := greatest(0, v_hp - 1);
    end if;
    v_eliminated := v_hp <= 0;
  elsif v_has_previous and v_room.mode = 'golf'
    and v_previous.done and v_previous.passed = v_previous.total
    and (p_passed < p_total or p_chars >= v_previous.chars) then
    v_passed := v_previous.passed;
    v_chars := v_previous.chars;
    v_hp := v_previous.hp;
    v_done := v_previous.done;
    v_elapsed := v_previous.time_ms;
  end if;
  v_elapsed := greatest(0, least(86400000,
    floor(extract(epoch from (v_now - v_room.round_started_at)) * 1000)::integer));
  if v_room.mode='golf' and v_has_previous and v_previous.done
    and v_previous.passed=v_previous.total and v_passed=v_previous.passed
    and v_chars=v_previous.chars then
    v_elapsed := v_previous.time_ms;
  end if;
  v_done := coalesce(v_done, v_passed = p_total or v_eliminated);
  if v_room.mode <> 'hp' then v_hp := 3; end if;

  insert into public.nerdlyy_classic_arena_submissions (
    room_code, round_number, user_id, peer_id, display_name,
    passed, total, chars, time_ms, hp, done, eliminated, judged_at
  ) values (
    p_room_code, v_room.round_number, p_user_id, v_member.peer_id, v_member.display_name,
    v_passed, p_total, v_chars, v_elapsed, v_hp, v_done, v_eliminated, v_now
  )
  on conflict (room_code, round_number, user_id) do update set
    passed = excluded.passed, total = excluded.total, chars = excluded.chars,
    time_ms = excluded.time_ms, hp = excluded.hp, done = excluded.done,
    eliminated = excluded.eliminated, judged_at = excluded.judged_at;

  v_payload := pg_catalog.jsonb_build_object(
    't', 'submit',
    'submission', pg_catalog.jsonb_build_object(
      'id', v_member.peer_id, 'name', v_member.display_name,
      'done', v_done, 'passed', v_passed, 'total', p_total,
      'chars', v_chars, 'timeMs', v_elapsed, 'hp', v_hp,
      'eliminated', v_eliminated
    )
  );
  insert into public.nerdlyy_classic_arena_events (
    room_code, sender_user_id, sender_peer_id, sender_name, sender_avatar,
    sender_is_host, event_type, payload
  ) values (
    p_room_code, p_user_id, v_member.peer_id, v_member.display_name, v_member.avatar_url,
    v_room.host_id = p_user_id, 'submit', v_payload
  ) returning seq into v_seq;

  update public.nerdlyy_classic_arena_members set last_seen_at = v_now
  where room_code = p_room_code and user_id = p_user_id;

  return pg_catalog.jsonb_build_object(
    'ok', true, 'seq', v_seq, 'submission', v_payload->'submission'
  );
end;
$function$;

-- Round outcome and points are reconstructed from trusted judge rows in SQL.
-- The host can request an end, but cannot supply winners, placements or scores.
create or replace function public.finish_nerdlyy_classic_arena_round(
  p_room_code text,
  p_force boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_room public.nerdlyy_classic_arena_rooms%rowtype;
  v_host public.nerdlyy_classic_arena_members%rowtype;
  v_active_count integer;
  v_submitted_count integer;
  v_all_submitted boolean;
  v_expired boolean;
  v_winner text := null;
  v_eliminated text := null;
  v_is_last boolean := false;
  v_new_eliminated text[];
  v_scores jsonb;
  v_streaks jsonb;
  v_placements jsonb;
  v_winners jsonb := '[]'::jsonb;
  v_bonus integer := 0;
  v_seq bigint;
  v_payload jsonb;
  v_now timestamptz := clock_timestamp();
  v_mode text;
begin
  if v_user_id is null then
    raise exception 'authenticated Arena host required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid Arena room code' using errcode = '22023';
  end if;
  select * into v_room from public.nerdlyy_classic_arena_rooms
  where room_code = p_room_code for update;
  if not found or v_room.status = 'closed' then
    raise exception 'Arena room not found or closed' using errcode = 'P0002';
  end if;
  if v_room.host_id <> v_user_id then
    raise exception 'only the room host can finish a round' using errcode = '42501';
  end if;
  select * into v_host from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id and state = 'active';
  if not found then raise exception 'active host membership required' using errcode = '42501'; end if;
  if not v_room.round_live then
    return pg_catalog.jsonb_build_object('ok', true, 'finished', false, 'alreadyFinished', true);
  end if;

  v_mode := v_room.mode;
  select count(*)::integer into v_active_count
  from public.nerdlyy_classic_arena_members m
  where m.room_code = p_room_code and m.state = 'active'
    and m.last_seen_at > v_now - interval '45 seconds'
    and (v_mode <> 'royale' or not (m.peer_id = any(v_room.eliminated_peers)))
    and (v_mode <> 'hp' or not exists (select 1 from public.nerdlyy_classic_arena_submissions hp
      where hp.room_code=m.room_code and hp.round_number=v_room.round_number
        and hp.user_id=m.user_id and hp.eliminated));
  select count(*)::integer into v_submitted_count
  from public.nerdlyy_classic_arena_submissions s
  join public.nerdlyy_classic_arena_members m
    on m.room_code = s.room_code and m.user_id = s.user_id and m.state = 'active'
  where s.room_code = p_room_code and s.round_number = v_room.round_number
    and s.done
    and (v_mode <> 'royale' or not (s.peer_id = any(v_room.eliminated_peers)));
  v_all_submitted := v_active_count > 0 and v_submitted_count >= v_active_count;
  v_expired := v_room.round_deadline_at is not null and v_room.round_deadline_at <= v_now;

  if v_mode = 'race' then
    select s.peer_id into v_winner
    from public.nerdlyy_classic_arena_submissions s
    join public.nerdlyy_classic_arena_members m
      on m.room_code=s.room_code and m.user_id=s.user_id and m.state='active'
    where s.room_code=p_room_code and s.round_number=v_room.round_number
      and s.done and s.passed=s.total
    order by s.time_ms asc, s.judged_at asc, s.peer_id asc limit 1;
    if v_winner is null and not (p_force or v_expired) then
      return pg_catalog.jsonb_build_object('ok', true, 'finished', false, 'reason', 'waiting_for_solution_or_deadline');
    end if;
  elsif v_mode = 'golf' then
    if not (p_force or v_expired or v_all_submitted) then
      return pg_catalog.jsonb_build_object('ok', true, 'finished', false, 'reason', 'waiting_for_all_submissions');
    end if;
    select s.peer_id into v_winner
    from public.nerdlyy_classic_arena_submissions s
    join public.nerdlyy_classic_arena_members m
      on m.room_code=s.room_code and m.user_id=s.user_id and m.state='active'
    where s.room_code=p_room_code and s.round_number=v_room.round_number
      and s.done and s.passed=s.total
    order by s.chars asc, s.time_ms asc, s.peer_id asc limit 1;
  elsif v_mode = 'hp' then
    select s.peer_id into v_winner
    from public.nerdlyy_classic_arena_submissions s
    join public.nerdlyy_classic_arena_members m
      on m.room_code=s.room_code and m.user_id=s.user_id and m.state='active'
    where s.room_code=p_room_code and s.round_number=v_room.round_number
      and s.done and s.passed=s.total and s.hp > 0 and not s.eliminated
    order by s.time_ms asc, s.judged_at asc, s.peer_id asc limit 1;
    if v_winner is null and v_active_count > 0 and not (p_force or v_expired) then
      return pg_catalog.jsonb_build_object('ok', true, 'finished', false, 'reason', 'waiting_for_winner_or_deadline');
    end if;
  else
    if v_active_count = 1 then
      select m.peer_id into v_winner from public.nerdlyy_classic_arena_members m
      where m.room_code=p_room_code and m.state='active'
        and m.last_seen_at > v_now - interval '45 seconds'
        and not (m.peer_id = any(v_room.eliminated_peers)) limit 1;
      v_is_last := true;
    elsif not (p_force or v_expired or v_all_submitted) then
      return pg_catalog.jsonb_build_object('ok', true, 'finished', false, 'reason', 'waiting_for_all_submissions');
    elsif v_submitted_count > 0 then
      select m.peer_id into v_eliminated
      from public.nerdlyy_classic_arena_members m
      left join public.nerdlyy_classic_arena_submissions s
        on s.room_code=m.room_code and s.user_id=m.user_id and s.round_number=v_room.round_number
      where m.room_code=p_room_code and m.state='active'
        and m.last_seen_at > v_now - interval '45 seconds'
        and not (m.peer_id = any(v_room.eliminated_peers))
      order by (coalesce(s.done,false) and coalesce(s.passed,0)=coalesce(s.total,v_room.current_test_count)) asc,
        coalesce(s.passed,0) asc, coalesce(s.chars,0) desc,
        m.display_name desc, m.peer_id desc
      limit 1;
      v_new_eliminated := array_append(v_room.eliminated_peers, v_eliminated);
      if v_active_count - 1 <= 1 then
        select m.peer_id into v_winner
        from public.nerdlyy_classic_arena_members m
        where m.room_code=p_room_code and m.state='active'
          and not (m.peer_id = any(v_new_eliminated)) limit 1;
        v_is_last := true;
      end if;
    elsif v_submitted_count = 0 then
      v_is_last := v_room.round_number >= v_room.rounds;
    end if;
  end if;

  v_is_last := v_is_last or v_room.round_number >= v_room.rounds;
  v_new_eliminated := coalesce(v_new_eliminated, v_room.eliminated_peers);

  -- Round placements are generated only from judge rows. A missing submission
  -- is represented as 0 tests passed; it is never accepted as a client score.
  select coalesce(pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'id', m.peer_id, 'name', m.display_name,
      'done', coalesce(s.done,false), 'passed', coalesce(s.passed,0),
      'total', coalesce(s.total,v_room.current_test_count),
      'chars', coalesce(s.chars,0), 'timeMs', coalesce(s.time_ms,0),
      'hp', coalesce(s.hp,3),
      'eliminated', (m.peer_id = any(v_new_eliminated)) or coalesce(s.eliminated,false)
    )
    order by
      case when v_mode='golf' then (coalesce(s.done,false) and coalesce(s.passed,0)=coalesce(s.total,v_room.current_test_count))::integer else 0 end desc,
      case when v_mode='golf' and coalesce(s.done,false) and coalesce(s.passed,0)=coalesce(s.total,v_room.current_test_count) then coalesce(s.chars,0) end asc nulls last,
      case when v_mode<>'golf' then (coalesce(s.done,false) and coalesce(s.passed,0)=coalesce(s.total,v_room.current_test_count))::integer end desc nulls last,
      case when v_mode<>'golf' then coalesce(s.time_ms,86400000) end asc nulls last,
      coalesce(s.passed,0) desc,
      coalesce(s.chars,0) asc,
      m.display_name asc
  ), '[]'::jsonb) into v_placements
  from public.nerdlyy_classic_arena_members m
  left join public.nerdlyy_classic_arena_submissions s
    on s.room_code=m.room_code and s.user_id=m.user_id and s.round_number=v_room.round_number
  where m.room_code=p_room_code and m.state='active'
    and m.last_seen_at > v_now - interval '45 seconds';

  v_scores := coalesce(v_room.room_scores, '{}'::jsonb);
  if v_mode='royale' and v_eliminated is not null then
    for v_host in select * from public.nerdlyy_classic_arena_members m
      where m.room_code=p_room_code and m.state='active'
        and m.last_seen_at > v_now - interval '45 seconds'
        and not (m.peer_id = any(v_new_eliminated))
    loop
      v_scores := pg_catalog.jsonb_set(v_scores, array[v_host.peer_id],
        to_jsonb(coalesce((v_scores->>v_host.peer_id)::integer,0)+1), true);
    end loop;
  end if;
  if v_winner is not null then
    v_scores := pg_catalog.jsonb_set(v_scores, array[v_winner],
      to_jsonb(coalesce((v_scores->>v_winner)::integer,0) + case when v_mode='golf' then greatest(2,v_active_count) else 1 end), true);
  end if;

  v_streaks := '{}'::jsonb;
  for v_host in select * from public.nerdlyy_classic_arena_members m
    where m.room_code=p_room_code and m.state='active'
  loop
    if v_winner is not null and v_host.peer_id=v_winner then
      v_bonus := least(3,greatest(0,coalesce((v_room.room_streaks->>v_host.peer_id)::integer,0)));
      v_streaks := pg_catalog.jsonb_set(v_streaks,array[v_host.peer_id],to_jsonb(v_bonus+1),true);
      if v_bonus > 0 then
        v_scores := pg_catalog.jsonb_set(v_scores,array[v_host.peer_id],
          to_jsonb(coalesce((v_scores->>v_host.peer_id)::integer,0)+v_bonus),true);
      end if;
    else
      v_streaks := pg_catalog.jsonb_set(v_streaks,array[v_host.peer_id],'0'::jsonb,true);
    end if;
  end loop;

  if v_is_last then
    select coalesce(pg_catalog.jsonb_agg(score_entry.key order by score_entry.key),'[]'::jsonb)
    into v_winners
    from pg_catalog.jsonb_each(v_scores) score_entry(key,value)
    where (score_entry.value)::integer = (
      select max((entry.value)::integer) from pg_catalog.jsonb_each(v_scores) entry(key,value)
    ) and coalesce((score_entry.value)::integer,0) > 0;
  end if;

  update public.nerdlyy_classic_arena_rooms
  set round_live=false, match_over=v_is_last,
      round_deadline_at=null,
      room_scores=v_scores,
      room_streaks=v_streaks,
      eliminated_peers=v_new_eliminated,
      updated_at=v_now
  where room_code=p_room_code;

  select * into v_host from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and user_id=v_user_id and state='active';

  v_payload := pg_catalog.jsonb_build_object(
    't','round-end','round',v_room.round_number,
    'winnerId',v_winner,'eliminatedId',v_eliminated,
    'placements',v_placements,'scores',v_scores,'streaks',v_streaks,
    'isLast',v_is_last,'matchWinners',v_winners
  );
  insert into public.nerdlyy_classic_arena_events (
    room_code,sender_user_id,sender_peer_id,sender_name,sender_avatar,
    sender_is_host,event_type,payload
  ) values (
    p_room_code,v_user_id,v_host.peer_id,v_host.display_name,v_host.avatar_url,
    true,'round-end',v_payload
  ) returning seq into v_seq;

  return pg_catalog.jsonb_build_object('ok',true,'finished',true,'seq',v_seq,'result',v_payload);
end;
$function$;

-- Membership identity originates from auth.uid(), never from browser-supplied IDs.
-- Emit a durable hello so late joiners can reconstruct the room from its log.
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
  v_seq bigint;
begin
  if v_user_id is null then raise exception 'sign in to join Classic Arena rooms' using errcode = '42501'; end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 16 then
    raise exception 'invalid Classic Arena join details' using errcode = '22023';
  end if;
  select * into v_room from public.nerdlyy_classic_arena_rooms
  where room_code=p_room_code for update;
  if not found or v_room.status='closed' then
    raise exception 'room not found or already closed' using errcode = 'P0002';
  end if;
  select * into v_member from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and user_id=v_user_id for update;
  if found and v_member.state='kicked' then
    raise exception 'you were removed from this room' using errcode = '42501';
  end if;
  select count(*)::integer into v_active from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and state='active' and last_seen_at>now()-interval '45 seconds';
  if v_member.user_id is null and v_active>=v_room.max_players then
    raise exception 'room is full' using errcode = 'P0001';
  end if;
  v_peer_id := 'p' || pg_catalog.substr(pg_catalog.replace(v_user_id::text,'-',''),1,12);
  v_name := pg_catalog.left(pg_catalog.btrim(p_display_name),16);
  v_avatar := case when p_avatar_url ~ '^https://' then pg_catalog.left(p_avatar_url,400) else null end;
  insert into public.nerdlyy_classic_arena_members(
    room_code,user_id,peer_id,display_name,avatar_url,state,joined_at,last_seen_at
  ) values(p_room_code,v_user_id,v_peer_id,v_name,v_avatar,'active',now(),now())
  on conflict(room_code,user_id) do update set
    peer_id=excluded.peer_id,display_name=excluded.display_name,avatar_url=excluded.avatar_url,
    state='active',last_seen_at=now();
  update public.nerdlyy_classic_arena_rooms
  set players=(select count(*)::smallint from public.nerdlyy_classic_arena_members
    where room_code=p_room_code and state='active' and last_seen_at>now()-interval '45 seconds'),
    updated_at=now()
  where room_code=p_room_code;
  select coalesce(max(seq),0) into v_cursor from public.nerdlyy_classic_arena_events where room_code=p_room_code;

  insert into public.nerdlyy_classic_arena_events(
    room_code,sender_user_id,sender_peer_id,sender_name,sender_avatar,
    sender_is_host,event_type,payload
  ) values(
    p_room_code,v_user_id,v_peer_id,v_name,v_avatar,v_room.host_id=v_user_id,
    'hello',pg_catalog.jsonb_build_object('t','hello')
  ) returning seq into v_seq;

  return pg_catalog.jsonb_build_object(
    'peerId',v_peer_id,'isHost',v_room.host_id=v_user_id,
    'hostPeerId',(select m.peer_id from public.nerdlyy_classic_arena_members m
      where m.room_code=p_room_code and m.user_id=v_room.host_id),
    'cursor',v_cursor,'maxPlayers',v_room.max_players,
    'settings',pg_catalog.jsonb_build_object(
      'mode',v_room.mode,'difficulty',v_room.difficulty,'rounds',v_room.rounds,
      'timeLimit',v_room.time_limit,'stake',v_room.stake,
      'visibility',v_room.visibility,'maxPlayers',v_room.max_players
    )
  );
end;
$function$;

-- The browser may chat/react/request presence, but cannot publish gameplay
-- state, claimed test results, elimination, round winners or match winners.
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
  v_payload jsonb;
  v_target text;
  v_recipient text := null;
  v_recent integer;
  v_seq bigint;
begin
  if v_user_id is null then raise exception 'sign in to send Classic Arena events' using errcode = '42501'; end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$'
    or p_event_type not in ('bye','chat','hello','kick','ping','react','room-close','sync-request')
    or p_payload is null or pg_catalog.jsonb_typeof(p_payload)<>'object'
    or pg_catalog.octet_length(p_payload::text)>24000 then
    raise exception 'invalid or client-forged Arena event' using errcode = '22023';
  end if;
  select * into v_room from public.nerdlyy_classic_arena_rooms
  where room_code=p_room_code for update;
  if not found then raise exception 'room not found' using errcode = 'P0002'; end if;
  select * into v_member from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and user_id=v_user_id for update;
  if not found or v_member.state<>'active' then raise exception 'active room membership required' using errcode = '42501'; end if;
  select count(*)::integer into v_recent from public.nerdlyy_classic_arena_events
  where room_code=p_room_code and sender_user_id=v_user_id and created_at>now()-interval '5 seconds';
  if v_recent>=30 then raise exception 'Arena event rate limit exceeded' using errcode = '57014'; end if;
  if p_event_type in ('kick','room-close') and v_room.host_id<>v_user_id then
    raise exception 'room owner privileges required' using errcode = '42501';
  end if;
  if v_room.status='closed' and p_event_type<>'bye' then
    raise exception 'room is closed' using errcode = 'P0001';
  end if;
  v_payload := p_payload - array['from','name','ava','host','adm','admin','isAdmin','isHost','peerId','senderId','payout','xp','amount']::text[];
  if p_event_type='chat' then
    if pg_catalog.jsonb_typeof(v_payload->'text')<>'string'
      or pg_catalog.char_length(v_payload->>'text')<1 or pg_catalog.char_length(v_payload->>'text')>200 then
      raise exception 'invalid Arena chat message' using errcode = '22023';
    end if;
    v_payload := pg_catalog.jsonb_build_object('text',v_payload->>'text','mid',pg_catalog.left(coalesce(v_payload->>'mid',''),64));
  elsif p_event_type='react' then
    if v_payload->>'emote' not in ('👍','❤️','😂','🎉','🔥','👏')
      or pg_catalog.jsonb_typeof(v_payload->'on')<>'boolean'
      or pg_catalog.char_length(coalesce(v_payload->>'mid',''))>64 then
      raise exception 'invalid Arena reaction' using errcode = '22023';
    end if;
    v_payload := pg_catalog.jsonb_build_object('mid',coalesce(v_payload->>'mid',''),'emote',v_payload->>'emote','on',(v_payload->>'on')::boolean);
  elsif p_event_type='bye' then
    update public.nerdlyy_classic_arena_members set state='left',last_seen_at=now()
    where room_code=p_room_code and user_id=v_user_id;
    if v_room.host_id=v_user_id then
      update public.nerdlyy_classic_arena_rooms set status='closed',round_live=false,updated_at=now()
      where room_code=p_room_code;
    end if;
    v_payload := '{}'::jsonb;
  elsif p_event_type='room-close' then
    update public.nerdlyy_classic_arena_rooms
    set status='closed', round_live=false, round_deadline_at=null, updated_at=now()
    where room_code=p_room_code;
    v_payload := pg_catalog.jsonb_build_object('reason',pg_catalog.left(coalesce(v_payload->>'reason','The host closed the room.'),140));
  elsif p_event_type='kick' then
    v_target := v_payload->>'id';
    if v_target is null or not exists(select 1 from public.nerdlyy_classic_arena_members
      where room_code=p_room_code and peer_id=v_target and state='active' and user_id<>v_room.host_id) then
      raise exception 'kick target is not an active non-host member' using errcode = '22023';
    end if;
    update public.nerdlyy_classic_arena_members set state='kicked',last_seen_at=now()
    where room_code=p_room_code and peer_id=v_target;
    v_payload := pg_catalog.jsonb_build_object('id',v_target,'by',v_member.display_name);
  else
    v_payload := '{}'::jsonb;
  end if;
  update public.nerdlyy_classic_arena_members set last_seen_at=now()
  where room_code=p_room_code and user_id=v_user_id and p_event_type not in ('bye','kick');
  insert into public.nerdlyy_classic_arena_events(
    room_code,sender_user_id,sender_peer_id,sender_name,sender_avatar,
    sender_is_host,event_type,recipient_peer_id,payload
  ) values(
    p_room_code,v_user_id,v_member.peer_id,v_member.display_name,v_member.avatar_url,
    v_room.host_id=v_user_id,p_event_type,v_recipient,
    v_payload||pg_catalog.jsonb_build_object('t',p_event_type,'from',v_member.peer_id,
      'name',v_member.display_name,'ava',coalesce(v_member.avatar_url,''),'host',v_room.host_id=v_user_id)
  ) returning seq into v_seq;
  if p_event_type in ('bye','kick','room-close') then
    update public.nerdlyy_classic_arena_rooms set players=(select count(*)::smallint
      from public.nerdlyy_classic_arena_members where room_code=p_room_code and state='active'
        and last_seen_at>now()-interval '45 seconds') where room_code=p_room_code;
  end if;
  delete from public.nerdlyy_classic_arena_events
  where room_code=p_room_code and created_at<now()-interval '2 days';
  return v_seq;
end;
$function$;

-- Readers do not lock the room row. The earlier FOR UPDATE on every 1.5s poll
-- serialized all readers and made the chat read path unnecessarily contended.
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
  if v_user_id is null then raise exception 'sign in to read Classic Arena events' using errcode = '42501'; end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then raise exception 'invalid room code' using errcode = '22023'; end if;
  select * into v_room from public.nerdlyy_classic_arena_rooms where room_code=p_room_code;
  if not found then raise exception 'room not found' using errcode = 'P0002'; end if;
  select * into v_member from public.nerdlyy_classic_arena_members
  where room_code=p_room_code and user_id=v_user_id;
  if not found then raise exception 'room membership required' using errcode = '42501'; end if;
  if v_member.state='active' and v_room.status<>'closed' then
    if not exists(select 1 from public.nerdlyy_classic_arena_members host_member
      where host_member.room_code=p_room_code and host_member.user_id=v_room.host_id
        and host_member.state='active' and host_member.last_seen_at>now()-interval '45 seconds') then
      update public.nerdlyy_classic_arena_rooms set status='closed',round_live=false,updated_at=now()
      where room_code=p_room_code and status<>'closed';
      v_room.status := 'closed';
    end if;
  end if;
  if v_member.state='kicked' then
    return pg_catalog.jsonb_build_object('events','[]'::jsonb,'cursor',coalesce(p_after,0),'kicked',true,'closed',true);
  end if;
  if v_member.state='left' then
    return pg_catalog.jsonb_build_object('events','[]'::jsonb,'cursor',coalesce(p_after,0),'left',true,'closed',true);
  end if;
  with batch as (
    select e.* from public.nerdlyy_classic_arena_events e
    where e.room_code=p_room_code and e.seq>greatest(coalesce(p_after,0),0)
    order by e.seq limit greatest(1,least(coalesce(p_limit,200),250))
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'seq',b.seq,'createdAt',b.created_at,
      'message',b.payload||pg_catalog.jsonb_build_object(
        't',b.event_type,'from',b.sender_peer_id,'name',b.sender_name,
        'ava',coalesce(b.sender_avatar,''),'host',b.sender_is_host)
    ) order by b.seq) filter(where b.recipient_peer_id is null or b.recipient_peer_id=v_member.peer_id),'[]'::jsonb),
    coalesce(max(b.seq),greatest(coalesce(p_after,0),0))
  into v_events,v_cursor from batch b;
  return pg_catalog.jsonb_build_object('events',v_events,'cursor',v_cursor,'kicked',false,'closed',v_room.status='closed');
end;
$function$;

revoke all on function public.start_nerdlyy_classic_arena_round(uuid,text,text,integer,boolean) from public,anon,authenticated;
revoke all on function public.record_nerdlyy_classic_arena_judged_submission(text,uuid,text,integer,integer,integer) from public,anon,authenticated;
revoke all on function public.reserve_nerdlyy_classic_arena_judge_request(text,uuid,text,integer) from public,anon,authenticated;
revoke all on function public.finish_nerdlyy_classic_arena_round(text,boolean) from public,anon;
grant execute on function public.start_nerdlyy_classic_arena_round(uuid,text,text,integer,boolean) to service_role;
grant execute on function public.record_nerdlyy_classic_arena_judged_submission(text,uuid,text,integer,integer,integer) to service_role;
grant execute on function public.reserve_nerdlyy_classic_arena_judge_request(text,uuid,text,integer) to service_role;
grant execute on function public.finish_nerdlyy_classic_arena_round(text,boolean) to authenticated;
