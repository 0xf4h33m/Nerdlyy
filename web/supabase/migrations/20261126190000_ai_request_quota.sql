-- Server-side per-account AI request budget.
-- The old localStorage quota is presentation only; this RPC is the authority.
-- Limits match the existing product caps: 6/minute, 40/hour, 80/day.

create table if not exists public.nerdlyy_ai_request_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);

create index if not exists nerdlyy_ai_request_log_user_time
  on public.nerdlyy_ai_request_log (user_id, requested_at desc);

alter table public.nerdlyy_ai_request_log enable row level security;
revoke all on public.nerdlyy_ai_request_log from public, anon, authenticated;

create or replace function public.consume_nerdlyy_ai_quota()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
  v_minute_count integer;
  v_hour_count integer;
  v_day_count integer;
  v_reset_at timestamptz;
  v_reason text;
  v_retry_after integer;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;

  -- Serialize quota consumption for this account across parallel requests.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  -- Retain at most 30 days of request history per account.
  delete from public.nerdlyy_ai_request_log
  where user_id = v_user_id
    and requested_at < v_now - interval '30 days';

  select
    count(*) filter (where requested_at >= v_now - interval '1 minute')::integer,
    count(*) filter (where requested_at >= v_now - interval '1 hour')::integer,
    count(*) filter (where requested_at >= v_now - interval '1 day')::integer
  into v_minute_count, v_hour_count, v_day_count
  from public.nerdlyy_ai_request_log
  where user_id = v_user_id
    and requested_at >= v_now - interval '1 day';

  if v_minute_count >= 6 then
    v_reason := 'minute';
    select min(recent.requested_at) + interval '1 minute'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_ai_request_log
        where user_id = v_user_id
          and requested_at >= v_now - interval '1 minute'
        order by requested_at desc
        limit 6
      ) as recent;
  elsif v_hour_count >= 40 then
    v_reason := 'hour';
    select min(recent.requested_at) + interval '1 hour'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_ai_request_log
        where user_id = v_user_id
          and requested_at >= v_now - interval '1 hour'
        order by requested_at desc
        limit 40
      ) as recent;
  elsif v_day_count >= 80 then
    v_reason := 'day';
    select min(recent.requested_at) + interval '1 day'
      into v_reset_at
      from (
        select requested_at
        from public.nerdlyy_ai_request_log
        where user_id = v_user_id
          and requested_at >= v_now - interval '1 day'
        order by requested_at desc
        limit 80
      ) as recent;
  else
    insert into public.nerdlyy_ai_request_log (user_id, requested_at)
    values (v_user_id, v_now);

    return jsonb_build_object(
      'allowed', true,
      'minuteUsed', v_minute_count + 1,
      'minuteLimit', 6,
      'hourUsed', v_hour_count + 1,
      'hourLimit', 40,
      'dayUsed', v_day_count + 1,
      'dayLimit', 80
    );
  end if;

  v_retry_after := greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);

  return jsonb_build_object(
    'allowed', false,
    'reason', v_reason,
    'retryAfterSeconds', v_retry_after,
    'resetsAt', v_reset_at,
    'minuteUsed', v_minute_count,
    'minuteLimit', 6,
    'hourUsed', v_hour_count,
    'hourLimit', 40,
    'dayUsed', v_day_count,
    'dayLimit', 80
  );
end;
$function$;

revoke all on function public.consume_nerdlyy_ai_quota() from public, anon;
grant execute on function public.consume_nerdlyy_ai_quota() to authenticated;
