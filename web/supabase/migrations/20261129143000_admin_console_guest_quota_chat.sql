-- Durable guest AI quotas, privileged administration RPCs, and audit history.
-- All administrative routines re-check the allowlist inside SECURITY DEFINER functions.

create table if not exists public.nerdlyy_guest_ai_request_log (
  id bigint generated always as identity primary key,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  requested_at timestamptz not null default now()
);
create index if not exists nerdlyy_guest_ai_request_log_fingerprint_time
  on public.nerdlyy_guest_ai_request_log (fingerprint, requested_at desc);
alter table public.nerdlyy_guest_ai_request_log enable row level security;
revoke all on public.nerdlyy_guest_ai_request_log from public, anon, authenticated;
revoke all on sequence public.nerdlyy_guest_ai_request_log_id_seq from public, anon, authenticated;

create or replace function public.consume_nerdlyy_guest_ai_quota(p_fingerprint text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := now();
  v_minute_count integer;
  v_day_count integer;
  v_reset_at timestamptz;
  v_retry_after integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid guest quota fingerprint' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-guest:' || p_fingerprint, 0)
  );

  -- Opportunistic retention cleanup; the table never needs more than 48 hours.
  if pg_catalog.mod(pg_catalog.abs(pg_catalog.hashtext(p_fingerprint)), 128) = 0 then
    delete from public.nerdlyy_guest_ai_request_log
    where requested_at < v_now - interval '48 hours';
  end if;

  select
    count(*) filter (where requested_at >= v_now - interval '1 minute')::integer,
    count(*)::integer
  into v_minute_count, v_day_count
  from public.nerdlyy_guest_ai_request_log
  where fingerprint = p_fingerprint
    and requested_at >= v_now - interval '24 hours';

  if v_minute_count >= 6 then
    select min(requested_at) + interval '1 minute'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_guest_ai_request_log
        where fingerprint = p_fingerprint
          and requested_at >= v_now - interval '1 minute'
        order by requested_at desc
        limit 6
      ) recent;
    v_retry_after := greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return pg_catalog.jsonb_build_object(
      'allowed', false, 'reason', 'minute',
      'retryAfterSeconds', v_retry_after,
      'minuteUsed', v_minute_count, 'minuteLimit', 6,
      'dayUsed', v_day_count, 'dayLimit', 30
    );
  end if;

  if v_day_count >= 30 then
    select min(requested_at) + interval '24 hours'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_guest_ai_request_log
        where fingerprint = p_fingerprint
          and requested_at >= v_now - interval '24 hours'
        order by requested_at desc
        limit 30
      ) recent;
    v_retry_after := greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return pg_catalog.jsonb_build_object(
      'allowed', false, 'reason', 'day',
      'retryAfterSeconds', v_retry_after,
      'minuteUsed', v_minute_count, 'minuteLimit', 6,
      'dayUsed', v_day_count, 'dayLimit', 30
    );
  end if;

  insert into public.nerdlyy_guest_ai_request_log (fingerprint, requested_at)
  values (p_fingerprint, v_now);

  return pg_catalog.jsonb_build_object(
    'allowed', true, 'reason', null, 'retryAfterSeconds', 0,
    'minuteUsed', v_minute_count + 1, 'minuteLimit', 6,
    'dayUsed', v_day_count + 1, 'dayLimit', 30
  );
end;
$function$;
revoke all on function public.consume_nerdlyy_guest_ai_quota(text) from public;
grant execute on function public.consume_nerdlyy_guest_ai_quota(text) to anon, authenticated;

create table if not exists public.nerdlyy_admin_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  target_user_id uuid,
  action text not null check (char_length(action) between 1 and 80),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_admin_audit_log_created
  on public.nerdlyy_admin_audit_log (created_at desc);
alter table public.nerdlyy_admin_audit_log enable row level security;
revoke all on public.nerdlyy_admin_audit_log from public, anon, authenticated;
revoke all on sequence public.nerdlyy_admin_audit_log_id_seq from public, anon, authenticated;

create or replace function public.get_nerdlyy_admin_console(
  p_query text default '',
  p_limit integer default 30,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_query text := pg_catalog.left(pg_catalog.lower(pg_catalog.btrim(coalesce(p_query, ''))), 100);
  v_limit integer := greatest(1, least(coalesce(p_limit, 30), 100));
  v_offset integer := greatest(0, least(coalesce(p_offset, 0), 100000));
  v_total integer;
  v_users jsonb;
  v_admins jsonb;
  v_audit jsonb;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  select count(*)::integer into v_total
  from auth.users u
  where v_query = ''
    or pg_catalog.lower(coalesce(u.email, '')) like '%' || v_query || '%'
    or u.id::text like '%' || v_query || '%';

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(page_row)), '[]'::jsonb)
  into v_users
  from (
    select
      u.id,
      u.email,
      u.created_at as "createdAt",
      u.last_sign_in_at as "lastSignInAt",
      u.email_confirmed_at as "emailConfirmedAt",
      u.banned_until as "bannedUntil",
      (u.banned_until is not null and u.banned_until > now()) as banned,
      exists (
        select 1 from public.nerdlyy_admin_allowlist a
        where a.email = pg_catalog.lower(coalesce(u.email, ''))
      ) as "isAdmin",
      (
        select count(*)::integer
        from public.nerdlyy_ai_request_log q
        where q.user_id = u.id and q.requested_at >= now() - interval '24 hours'
      ) as "aiRequests24h"
    from auth.users u
    where v_query = ''
      or pg_catalog.lower(coalesce(u.email, '')) like '%' || v_query || '%'
      or u.id::text like '%' || v_query || '%'
    order by u.created_at desc
    limit v_limit offset v_offset
  ) page_row;

  select coalesce(pg_catalog.jsonb_agg(a.email order by a.email), '[]'::jsonb)
  into v_admins
  from public.nerdlyy_admin_allowlist a;

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(audit_row)), '[]'::jsonb)
  into v_audit
  from (
    select
      l.id,
      actor.email as "actorEmail",
      target.email as "targetEmail",
      l.action,
      l.metadata,
      l.created_at as "createdAt"
    from public.nerdlyy_admin_audit_log l
    left join auth.users actor on actor.id = l.actor_user_id
    left join auth.users target on target.id = l.target_user_id
    order by l.created_at desc
    limit 30
  ) audit_row;

  return pg_catalog.jsonb_build_object(
    'users', v_users, 'totalUsers', v_total,
    'limit', v_limit, 'offset', v_offset,
    'admins', v_admins, 'auditLog', v_audit,
    'asOf', now()
  );
end;
$function$;
revoke all on function public.get_nerdlyy_admin_console(text, integer, integer) from public, anon;
grant execute on function public.get_nerdlyy_admin_console(text, integer, integer) to authenticated;

create or replace function public.admin_set_nerdlyy_user_ban(
  p_user_id uuid,
  p_banned boolean,
  p_hours integer default 876000
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text;
  v_until timestamptz;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'cannot suspend or reinstate the current administrator account' using errcode = '22023';
  end if;

  select email into v_email from auth.users where id = p_user_id for update;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  if exists (
    select 1 from public.nerdlyy_admin_allowlist
    where email = pg_catalog.lower(coalesce(v_email, ''))
  ) then
    raise exception 'admin accounts cannot be suspended from the user console' using errcode = '42501';
  end if;

  if p_banned then
    if p_hours is null or p_hours < 1 or p_hours > 876000 then
      raise exception 'ban duration must be between 1 hour and 100 years' using errcode = '22023';
    end if;
    v_until := now() + pg_catalog.make_interval(hours => p_hours);
  else
    v_until := null;
  end if;

  update auth.users set banned_until = v_until where id = p_user_id;
  insert into public.nerdlyy_admin_audit_log (actor_user_id, target_user_id, action, metadata)
  values (auth.uid(), p_user_id, case when p_banned then 'user.suspend' else 'user.reinstate' end,
    pg_catalog.jsonb_build_object('email', v_email, 'bannedUntil', v_until));
  return v_until;
end;
$function$;
revoke all on function public.admin_set_nerdlyy_user_ban(uuid, boolean, integer) from public, anon;
grant execute on function public.admin_set_nerdlyy_user_ban(uuid, boolean, integer) to authenticated;

create or replace function public.admin_reset_nerdlyy_user_ai_quota(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text;
  v_deleted integer;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'user ID is required' using errcode = '22023';
  end if;
  select email into v_email from auth.users where id = p_user_id;
  if not found then raise exception 'user not found' using errcode = 'P0002'; end if;
  delete from public.nerdlyy_ai_request_log where user_id = p_user_id;
  get diagnostics v_deleted = row_count;
  insert into public.nerdlyy_admin_audit_log (actor_user_id, target_user_id, action, metadata)
  values (auth.uid(), p_user_id, 'user.ai_quota_reset',
    pg_catalog.jsonb_build_object('email', v_email, 'deletedRequests', v_deleted));
  return v_deleted;
end;
$function$;
revoke all on function public.admin_reset_nerdlyy_user_ai_quota(uuid) from public, anon;
grant execute on function public.admin_reset_nerdlyy_user_ai_quota(uuid) to authenticated;

create or replace function public.admin_set_nerdlyy_admin_email(p_email text, p_grant boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_count integer;
  v_actor_email text;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or pg_catalog.char_length(v_email) > 254 then
    raise exception 'enter a valid email address' using errcode = '22023';
  end if;
  select pg_catalog.lower(coalesce(email, '')) into v_actor_email
  from auth.users where id = auth.uid();

  if p_grant then
    insert into public.nerdlyy_admin_allowlist (email) values (v_email)
    on conflict (email) do nothing;
  else
    if v_email = v_actor_email then
      raise exception 'you cannot remove your own administrator access' using errcode = '42501';
    end if;
    select count(*)::integer into v_count from public.nerdlyy_admin_allowlist;
    if v_count <= 1 then
      raise exception 'the platform must retain at least one administrator' using errcode = '23514';
    end if;
    delete from public.nerdlyy_admin_allowlist where email = v_email;
    if not found then raise exception 'administrator email not found' using errcode = 'P0002'; end if;
  end if;

  insert into public.nerdlyy_admin_audit_log (actor_user_id, action, metadata)
  values (auth.uid(), case when p_grant then 'admin.grant' else 'admin.revoke' end,
    pg_catalog.jsonb_build_object('email', v_email));
  return true;
end;
$function$;
revoke all on function public.admin_set_nerdlyy_admin_email(text, boolean) from public, anon;
grant execute on function public.admin_set_nerdlyy_admin_email(text, boolean) to authenticated;

create or replace function public.admin_close_nerdlyy_arena_room(p_room_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if p_room_code is null or p_room_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid Arena room code' using errcode = '22023';
  end if;
  update public.nerdlyy_classic_arena_rooms
  set status = 'closed', round_live = false, updated_at = now()
  where room_code = p_room_code and status <> 'closed';
  if not found then raise exception 'open Arena room not found' using errcode = 'P0002'; end if;
  insert into public.nerdlyy_admin_audit_log (actor_user_id, action, metadata)
  values (auth.uid(), 'arena.room_close', pg_catalog.jsonb_build_object('roomCode', p_room_code));
  return true;
end;
$function$;
revoke all on function public.admin_close_nerdlyy_arena_room(text) from public, anon;
grant execute on function public.admin_close_nerdlyy_arena_room(text) to authenticated;

-- Return authenticated Arena message timestamps so clients can render a proper chat history.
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
  if not found then raise exception 'room not found' using errcode = 'P0002'; end if;

  select * into v_member
  from public.nerdlyy_classic_arena_members
  where room_code = p_room_code and user_id = v_user_id;
  if not found then raise exception 'room membership required' using errcode = '42501'; end if;

  -- Event polling is also the room heartbeat, so active readers keep membership alive.
  update public.nerdlyy_classic_arena_members
  set last_seen_at = now()
  where room_code = p_room_code and user_id = v_user_id and state = 'active';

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
        'createdAt', b.created_at,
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
    'events', v_events, 'cursor', v_cursor,
    'kicked', false, 'closed', v_room.status = 'closed'
  );
end;
$function$;
revoke all on function public.read_nerdlyy_classic_arena_events(text, bigint, integer) from public, anon;
grant execute on function public.read_nerdlyy_classic_arena_events(text, bigint, integer) to authenticated;
