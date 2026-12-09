-- Fix the guest AI quota window and horizon (PDF finding C3).
--
-- Observed in production: a guest was daily-blocked while the API reported
-- used=6 / limit=30, and retryAfterSeconds was non-monotonic (82834 -> 86078
-- within a minute), because the previous definition computed the reset
-- horizon as min(requested_at) + 24h over a ROLLING window: as old rows age
-- out of the window, min(requested_at) jumps forward and the horizon moves
-- both backward and forward. A countdown rendered from it is unusable.
--
-- The day window is now calendar-fixed (UTC midnight), so the reset instant
-- is a constant for the whole day and retryAfterSeconds decreases exactly
-- with wall-clock time. dayUsed counts only requests in the CURRENT day
-- bucket, so the reported usage matches the enforced bucket.

create or replace function public.consume_nerdlyy_guest_ai_quota(p_fingerprint text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := now();
  v_day_start timestamptz;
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

  -- Fixed day boundary: one UTC calendar day. The horizon for a day refusal
  -- is the NEXT boundary, constant for the whole day.
  v_day_start := date_trunc('day', v_now at time zone 'utc') at time zone 'utc';

  if pg_catalog.mod(pg_catalog.abs(pg_catalog.hashtext(p_fingerprint)), 128) = 0 then
    delete from public.nerdlyy_guest_ai_request_log
    where requested_at < v_now - interval '48 hours';
  end if;

  select
    count(*) filter (where requested_at >= v_now - interval '1 minute')::integer,
    count(*) filter (where requested_at >= v_day_start)::integer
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
    -- Next UTC midnight: one stable horizon for the entire day bucket.
    v_reset_at := (v_day_start + interval '1 day');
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
