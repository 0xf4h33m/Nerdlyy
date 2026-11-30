-- Security hardening: enforce test deadlines and creation limits in PostgreSQL,
-- close direct learner progress writes, and bound Connect quarantine storage.

-- 1) A late submission must never become a graded submission, even when the
-- submit RPC is called directly after the browser timer has expired.
create or replace function private.nerdlyy_guard_test_submission_deadline()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'in_progress'
     and new.status = 'submitted'
     and old.expires_at <= clock_timestamp() then
    new.status := 'expired';
    new.answers := old.answers;
    new.submitted_at := null;
    new.score := null;
    new.correct_count := null;
    new.time_taken_seconds := old.duration_seconds;
    new.result := pg_catalog.jsonb_build_object(
      'status', 'expired',
      'expiredAt', old.expires_at
    );
  end if;
  return new;
end;
$$;

revoke all on function private.nerdlyy_guard_test_submission_deadline() from public, anon, authenticated;

drop trigger if exists nerdlyy_test_submission_deadline_guard on public.nerdlyy_test_sessions;
create trigger nerdlyy_test_submission_deadline_guard
before update of status on public.nerdlyy_test_sessions
for each row execute function private.nerdlyy_guard_test_submission_deadline();

-- 2) Verified/quick tests are cheap to create but can still be abused to grow
-- the session table. Serialize per learner and enforce active, minute and day
-- limits at the database boundary (including direct RPC calls).
create or replace function private.nerdlyy_limit_verified_test_creation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_active integer;
  v_minute integer;
  v_day integer;
begin
  if new.mode not in ('verified', 'quick') then
    return new;
  end if;

  if v_user is null or new.user_id <> v_user then
    raise exception 'authenticated learner required'
      using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-verified-test:' || v_user::text, 0)
  );

  select
    (count(*) filter (where status = 'in_progress' and expires_at > v_now))::integer,
    (count(*) filter (where created_at > v_now - interval '1 minute'))::integer,
    (count(*) filter (where created_at > v_now - interval '1 day'))::integer
  into v_active, v_minute, v_day
  from public.nerdlyy_test_sessions
  where user_id = v_user
    and mode in ('verified', 'quick')
    and created_at > v_now - interval '1 day';

  if v_active >= 3 then
    raise exception 'too many active verified tests; finish or wait for an existing test'
      using errcode = 'P0001';
  end if;
  if v_minute >= 5 or v_day >= 30 then
    raise exception 'verified test creation limit reached; try again later'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.nerdlyy_limit_verified_test_creation() from public, anon, authenticated;

drop trigger if exists nerdlyy_verified_test_creation_limit on public.nerdlyy_test_sessions;
create trigger nerdlyy_verified_test_creation_limit
before insert on public.nerdlyy_test_sessions
for each row execute function private.nerdlyy_limit_verified_test_creation();

-- 3) The old progress RPC trusted caller-supplied status and score. Learners
-- must use the authenticated API, which validates the item and concept check.
-- Only the server's service-role client may now call the write RPC.
revoke all on function public.record_nerdlyy_progress(text, text, text, integer)
  from public, anon, authenticated;

create or replace function public.record_nerdlyy_progress_for_user(
  p_user_id uuid,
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
  v_progress public.nerdlyy_learning_progress;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then
    raise exception 'server authorization required' using errcode = '42501';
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
    (p_user_id, p_feature, p_item_id, p_status, 1, p_score,
      case when p_status = 'completed' then clock_timestamp() else null end,
      clock_timestamp(), clock_timestamp())
  on conflict (user_id, feature, item_id) do update set
    attempts = public.nerdlyy_learning_progress.attempts + 1,
    best_score = greatest(public.nerdlyy_learning_progress.best_score, excluded.best_score),
    status = case
      when public.nerdlyy_learning_progress.status = 'completed' or excluded.status = 'completed'
      then 'completed' else 'started' end,
    completed_at = coalesce(public.nerdlyy_learning_progress.completed_at, excluded.completed_at),
    updated_at = clock_timestamp()
  returning * into v_progress;

  return v_progress;
end;
$fn$;

revoke all on function public.record_nerdlyy_progress_for_user(uuid, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.record_nerdlyy_progress_for_user(uuid, text, text, text, integer)
  to service_role;

-- 4) Bound Connect quarantine uploads per account. The bucket remains private;
-- this policy does not approve or expose quarantined files.
create or replace function private.nerdlyy_connect_upload_within_quota(
  p_name text,
  p_metadata jsonb
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_size bigint;
  v_count bigint;
  v_total bigint;
begin
  if v_user is null
     or p_name is null
     or (storage.foldername(p_name))[1] is distinct from v_user::text
     or p_metadata is null
     or coalesce(p_metadata ->> 'size', '') !~ '^[0-9]{1,12}$' then
    return false;
  end if;

  v_size := (p_metadata ->> 'size')::bigint;
  if v_size < 1 or v_size > 10485760 then
    return false;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-connect-upload:' || v_user::text, 0)
  );

  select count(*)::bigint,
         coalesce(sum(coalesce(nullif(metadata ->> 'size', '')::bigint, 0)), 0)::bigint
    into v_count, v_total
  from storage.objects
  where bucket_id = 'nerdlyy-connect-quarantine'
    and (storage.foldername(name))[1] = v_user::text;

  return v_count < 20 and v_total + v_size <= 52428800;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$$;

revoke all on function private.nerdlyy_connect_upload_within_quota(text, jsonb)
  from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.nerdlyy_connect_upload_within_quota(text, jsonb)
  to authenticated;

drop policy if exists "Connect users upload to own quarantine folder" on storage.objects;
create policy "Connect users upload within own quarantine quota"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'nerdlyy-connect-quarantine'
  and private.nerdlyy_connect_upload_within_quota(name, metadata)
);

create or replace function private.nerdlyy_connect_upload_deletable(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and (storage.foldername(p_name))[1] = auth.uid()::text
    and not exists (
      select 1 from public.nerdlyy_connect_attachments a
      where a.storage_path = p_name
    );
$$;

revoke all on function private.nerdlyy_connect_upload_deletable(text) from public, anon;
grant execute on function private.nerdlyy_connect_upload_deletable(text) to authenticated;

drop policy if exists "Connect users delete own quarantine uploads" on storage.objects;
create policy "Connect users delete unlinked own quarantine uploads"
on storage.objects for delete to authenticated
using (
  bucket_id = 'nerdlyy-connect-quarantine'
  and private.nerdlyy_connect_upload_deletable(name)
);
