-- Profile pictures and safe administrative control of guest AI quotas.
-- Uploaded avatars are public to support shared profile, leaderboard and Arena surfaces.
-- Storage writes/deletes are restricted to the authenticated user's own UUID folder.

alter table public.nerdlyy_profiles
  add column if not exists avatar_url text;

do $migration$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'nerdlyy_profiles_avatar_url_https'
      and conrelid = 'public.nerdlyy_profiles'::regclass
  ) then
    alter table public.nerdlyy_profiles
      add constraint nerdlyy_profiles_avatar_url_https
      check (
        avatar_url is null
        or (
          pg_catalog.char_length(avatar_url) <= 900
          and avatar_url ~ '^https://'
        )
      );
  end if;
end;
$migration$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nerdlyy-avatars',
  'nerdlyy-avatars',
  true,
  2097152,
  array['image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Nerdlyy users read own avatar metadata" on storage.objects;
create policy "Nerdlyy users read own avatar metadata"
on storage.objects for select to authenticated
using (
  bucket_id = 'nerdlyy-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Nerdlyy users upload own avatar" on storage.objects;
create policy "Nerdlyy users upload own avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'nerdlyy-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Nerdlyy users replace own avatar" on storage.objects;
create policy "Nerdlyy users replace own avatar"
on storage.objects for update to authenticated
using (
  bucket_id = 'nerdlyy-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'nerdlyy-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Nerdlyy users delete own avatar" on storage.objects;
create policy "Nerdlyy users delete own avatar"
on storage.objects for delete to authenticated
using (
  bucket_id = 'nerdlyy-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create table if not exists public.nerdlyy_guest_ai_policy (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true,
  requests_per_minute integer not null default 6 check (requests_per_minute between 1 and 60),
  requests_per_day integer not null default 30 check (requests_per_day between 1 and 1000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  check (requests_per_minute <= requests_per_day)
);

alter table public.nerdlyy_guest_ai_policy enable row level security;
revoke all on public.nerdlyy_guest_ai_policy from public, anon, authenticated;

insert into public.nerdlyy_guest_ai_policy (singleton, enabled, requests_per_minute, requests_per_day)
values (true, true, 6, 30)
on conflict (singleton) do nothing;

create or replace function public.get_nerdlyy_guest_ai_policy()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_policy public.nerdlyy_guest_ai_policy%rowtype;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  select * into v_policy
  from public.nerdlyy_guest_ai_policy
  where singleton = true;

  if not found then
    return pg_catalog.jsonb_build_object(
      'enabled', true,
      'requestsPerMinute', 6,
      'requestsPerDay', 30,
      'updatedAt', null
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'enabled', v_policy.enabled,
    'requestsPerMinute', v_policy.requests_per_minute,
    'requestsPerDay', v_policy.requests_per_day,
    'updatedAt', v_policy.updated_at
  );
end;
$function$;

revoke all on function public.get_nerdlyy_guest_ai_policy() from public, anon;
grant execute on function public.get_nerdlyy_guest_ai_policy() to authenticated;

create or replace function public.admin_update_nerdlyy_guest_ai_policy(
  p_enabled boolean,
  p_requests_per_minute integer,
  p_requests_per_day integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_policy public.nerdlyy_guest_ai_policy%rowtype;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  if p_enabled is null
    or p_requests_per_minute is null
    or p_requests_per_day is null
    or p_requests_per_minute < 1
    or p_requests_per_minute > 60
    or p_requests_per_day < 1
    or p_requests_per_day > 1000
    or p_requests_per_minute > p_requests_per_day
  then
    raise exception 'guest AI limits are outside the allowed range' using errcode = '22023';
  end if;

  insert into public.nerdlyy_guest_ai_policy (
    singleton, enabled, requests_per_minute, requests_per_day, updated_at, updated_by
  )
  values (
    true, p_enabled, p_requests_per_minute, p_requests_per_day, now(), auth.uid()
  )
  on conflict (singleton) do update
    set enabled = excluded.enabled,
        requests_per_minute = excluded.requests_per_minute,
        requests_per_day = excluded.requests_per_day,
        updated_at = now(),
        updated_by = auth.uid()
  returning * into v_policy;

  insert into public.nerdlyy_admin_audit_log (actor_user_id, action, metadata)
  values (
    auth.uid(),
    'guest_ai.policy_update',
    pg_catalog.jsonb_build_object(
      'enabled', v_policy.enabled,
      'requestsPerMinute', v_policy.requests_per_minute,
      'requestsPerDay', v_policy.requests_per_day
    )
  );

  return pg_catalog.jsonb_build_object(
    'enabled', v_policy.enabled,
    'requestsPerMinute', v_policy.requests_per_minute,
    'requestsPerDay', v_policy.requests_per_day,
    'updatedAt', v_policy.updated_at
  );
end;
$function$;

revoke all on function public.admin_update_nerdlyy_guest_ai_policy(boolean, integer, integer) from public, anon;
grant execute on function public.admin_update_nerdlyy_guest_ai_policy(boolean, integer, integer) to authenticated;

-- Replace the fixed 6/minute and 30/day guest limits with an admin-managed policy.
-- Fingerprint advisory locks and the rolling-window calculations remain server-side.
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
  v_minute_limit integer := 6;
  v_day_limit integer := 30;
  v_enabled boolean := true;
  v_reset_at timestamptz;
  v_retry_after integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid guest quota fingerprint' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-guest:' || p_fingerprint, 0)
  );

  select enabled, requests_per_minute, requests_per_day
    into v_enabled, v_minute_limit, v_day_limit
  from public.nerdlyy_guest_ai_policy
  where singleton = true;

  v_minute_limit := coalesce(v_minute_limit, 6);
  v_day_limit := coalesce(v_day_limit, 30);
  v_enabled := coalesce(v_enabled, true);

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

  if not v_enabled then
    return pg_catalog.jsonb_build_object(
      'allowed', false, 'reason', 'disabled', 'retryAfterSeconds', 0,
      'minuteUsed', v_minute_count, 'minuteLimit', v_minute_limit,
      'dayUsed', v_day_count, 'dayLimit', v_day_limit
    );
  end if;

  if v_minute_count >= v_minute_limit then
    select min(requested_at) + interval '1 minute'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_guest_ai_request_log
        where fingerprint = p_fingerprint
          and requested_at >= v_now - interval '1 minute'
        order by requested_at desc
        limit v_minute_limit
      ) recent;
    v_retry_after := greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return pg_catalog.jsonb_build_object(
      'allowed', false, 'reason', 'minute',
      'retryAfterSeconds', v_retry_after,
      'minuteUsed', v_minute_count, 'minuteLimit', v_minute_limit,
      'dayUsed', v_day_count, 'dayLimit', v_day_limit
    );
  end if;

  if v_day_count >= v_day_limit then
    select min(requested_at) + interval '24 hours'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_guest_ai_request_log
        where fingerprint = p_fingerprint
          and requested_at >= v_now - interval '24 hours'
        order by requested_at desc
        limit v_day_limit
      ) recent;
    v_retry_after := greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return pg_catalog.jsonb_build_object(
      'allowed', false, 'reason', 'day',
      'retryAfterSeconds', v_retry_after,
      'minuteUsed', v_minute_count, 'minuteLimit', v_minute_limit,
      'dayUsed', v_day_count, 'dayLimit', v_day_limit
    );
  end if;

  insert into public.nerdlyy_guest_ai_request_log (fingerprint, requested_at)
  values (p_fingerprint, v_now);

  return pg_catalog.jsonb_build_object(
    'allowed', true, 'reason', null, 'retryAfterSeconds', 0,
    'minuteUsed', v_minute_count + 1, 'minuteLimit', v_minute_limit,
    'dayUsed', v_day_count + 1, 'dayLimit', v_day_limit
  );
end;
$function$;

revoke all on function public.consume_nerdlyy_guest_ai_quota(text) from public;
grant execute on function public.consume_nerdlyy_guest_ai_quota(text) to anon, authenticated;
