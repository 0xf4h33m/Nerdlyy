-- Atomic feedback abuse controls. The rate-limit ledger is server-only.
create table if not exists public.nerdlyy_feedback_rate_events (
  id bigint generated always as identity primary key,
  fingerprint text not null check (char_length(fingerprint) = 64),
  user_id uuid references auth.users(id) on delete set null,
  message_hash text not null check (char_length(message_hash) = 64),
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_feedback_rate_fingerprint_time
  on public.nerdlyy_feedback_rate_events (fingerprint, created_at desc);
create index if not exists nerdlyy_feedback_rate_user_time
  on public.nerdlyy_feedback_rate_events (user_id, created_at desc);
revoke all on public.nerdlyy_feedback_rate_events from public, anon, authenticated;
grant all on public.nerdlyy_feedback_rate_events to service_role;

create or replace function public.consume_nerdlyy_feedback_quota(
  p_fingerprint text, p_user_id uuid, p_message_hash text
) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_recent integer;
  v_daily integer;
  v_duplicate boolean;
  v_retry integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$'
    or p_message_hash is null or p_message_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid feedback quota request' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('feedback:' || p_fingerprint, 0));
  if p_user_id is not null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('feedback-user:' || p_user_id::text, 0));
  end if;
  delete from public.nerdlyy_feedback_rate_events where created_at < now() - interval '2 days';
  select count(*)::integer into v_recent
  from public.nerdlyy_feedback_rate_events e
  where e.created_at >= now() - interval '15 minutes'
    and (e.fingerprint = p_fingerprint or (p_user_id is not null and e.user_id = p_user_id));
  select count(*)::integer into v_daily
  from public.nerdlyy_feedback_rate_events e
  where e.created_at >= now() - interval '24 hours'
    and (e.fingerprint = p_fingerprint or (p_user_id is not null and e.user_id = p_user_id));
  select exists (
    select 1 from public.nerdlyy_feedback_rate_events e
    where e.message_hash = p_message_hash
      and (e.fingerprint = p_fingerprint or (p_user_id is not null and e.user_id = p_user_id))
      and e.created_at >= now() - interval '10 minutes'
  ) into v_duplicate;
  if v_duplicate then
    return jsonb_build_object('allowed', false, 'reason', 'duplicate', 'retryAfterSeconds', 600);
  end if;
  if v_recent >= 3 then
    select greatest(1, ceil(extract(epoch from (min(created_at) + interval '15 minutes' - now())))::integer)
      into v_retry from public.nerdlyy_feedback_rate_events e
      where e.created_at >= now() - interval '15 minutes'
        and (e.fingerprint = p_fingerprint or (p_user_id is not null and e.user_id = p_user_id));
    return jsonb_build_object('allowed', false, 'reason', 'minute', 'retryAfterSeconds', coalesce(v_retry, 900));
  end if;
  if v_daily >= 6 then
    select greatest(1, ceil(extract(epoch from (min(created_at) + interval '24 hours' - now())))::integer)
      into v_retry from public.nerdlyy_feedback_rate_events e
      where e.created_at >= now() - interval '24 hours'
        and (e.fingerprint = p_fingerprint or (p_user_id is not null and e.user_id = p_user_id));
    return jsonb_build_object('allowed', false, 'reason', 'daily', 'retryAfterSeconds', coalesce(v_retry, 86400));
  end if;
  insert into public.nerdlyy_feedback_rate_events(fingerprint, user_id, message_hash)
  values (p_fingerprint, p_user_id, p_message_hash);
  return jsonb_build_object('allowed', true, 'reason', null, 'retryAfterSeconds', 0);
end;
$$;
revoke all on function public.consume_nerdlyy_feedback_quota(text, uuid, text) from public, anon, authenticated;
grant execute on function public.consume_nerdlyy_feedback_quota(text, uuid, text) to service_role;

-- Admin inbox deletion is deliberately admin-only; no end-user delete policy is added.
drop policy if exists "feedback: admins delete" on public.feedback;
create policy "feedback: admins delete" on public.feedback
  for delete to authenticated using (public.is_nerdlyy_admin());
grant delete on public.feedback to authenticated;


-- Durable admin announcement records keep broadcasts grouped in the inbox.
create table if not exists public.nerdlyy_admin_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 1 and 240),
  recipient_count integer not null check (recipient_count > 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.nerdlyy_connect_notifications
  add column if not exists announcement_id uuid references public.nerdlyy_admin_announcements(id) on delete cascade;
create index if not exists nerdlyy_admin_announcements_created
  on public.nerdlyy_admin_announcements (created_at desc);
create index if not exists nerdlyy_connect_notifications_announcement
  on public.nerdlyy_connect_notifications (announcement_id) where announcement_id is not null;
alter table public.nerdlyy_admin_announcements enable row level security;
revoke all on public.nerdlyy_admin_announcements from public, anon, authenticated;
grant all on public.nerdlyy_admin_announcements to service_role;
