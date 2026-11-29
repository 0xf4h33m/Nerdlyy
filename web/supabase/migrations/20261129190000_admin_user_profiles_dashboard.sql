-- Admin user profile details and an actionable account-health dashboard.
-- Both RPCs are restricted to the authenticated admin allowlist and return
-- only explicitly selected profile/auth fields (never auth secrets or tokens).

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
    or u.id::text like '%' || v_query || '%'
    or pg_catalog.lower(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')) like '%' || v_query || '%';

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(page_row)), '[]'::jsonb)
  into v_users
  from (
    select
      u.id,
      u.email,
      coalesce(
        nullif(pg_catalog.left(pg_catalog.btrim(p.display_name), 80), ''),
        nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'full_name'), 80), ''),
        nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'name'), 80), ''),
        'Learner'
      ) as "displayName",
      coalesce(
        case when p.avatar_url like 'https://%' and pg_catalog.char_length(p.avatar_url) <= 900 then p.avatar_url end,
        case
          when coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '') like 'https://%'
            and pg_catalog.char_length(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '')) <= 900
          then coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
        end
      ) as "avatarUrl",
      nullif(pg_catalog.left(p.grade_level, 60), '') as "gradeLevel",
      nullif(pg_catalog.left(p.preferred_language, 35), '') as "preferredLanguage",
      p.updated_at as "profileUpdatedAt",
      u.phone,
      u.phone_confirmed_at as "phoneConfirmedAt",
      case
        when pg_catalog.jsonb_typeof(u.raw_app_meta_data -> 'providers') = 'array' then
          coalesce(
            (select pg_catalog.jsonb_agg(provider order by provider)
             from pg_catalog.jsonb_array_elements_text(u.raw_app_meta_data -> 'providers') as providers(provider)),
            pg_catalog.jsonb_build_array('email')
          )
        else pg_catalog.jsonb_build_array(coalesce(nullif(u.raw_app_meta_data ->> 'provider', ''), 'email'))
      end as "authProviders",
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
    left join public.nerdlyy_profiles p on p.user_id = u.id
    where v_query = ''
      or pg_catalog.lower(coalesce(u.email, '')) like '%' || v_query || '%'
      or u.id::text like '%' || v_query || '%'
      or pg_catalog.lower(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')) like '%' || v_query || '%'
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

create or replace function public.get_nerdlyy_admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_signups jsonb;
  v_total integer;
  v_active integer;
  v_new integer;
  v_verified integer;
  v_unverified integer;
  v_suspended integer;
  v_profiled integer;
  v_complete integer;
  v_ai_requests integer;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  select count(*)::integer,
    count(*) filter (where last_sign_in_at >= now() - interval '7 days')::integer,
    count(*) filter (where created_at >= now() - interval '7 days')::integer,
    count(*) filter (where email_confirmed_at is not null)::integer,
    count(*) filter (where email_confirmed_at is null)::integer,
    count(*) filter (where banned_until is not null and banned_until > now())::integer
  into v_total, v_active, v_new, v_verified, v_unverified, v_suspended
  from auth.users;

  select
    count(*) filter (where p.user_id is not null)::integer,
    count(*) filter (
      where nullif(pg_catalog.btrim(p.display_name), '') is not null
        and nullif(pg_catalog.btrim(p.grade_level), '') is not null
        and nullif(pg_catalog.btrim(p.preferred_language), '') is not null
    )::integer
  into v_profiled, v_complete
  from auth.users u
  left join public.nerdlyy_profiles p on p.user_id = u.id;

  select count(*)::integer into v_ai_requests
  from public.nerdlyy_ai_request_log
  where requested_at >= now() - interval '24 hours';

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'date', pg_catalog.to_char(days.day_value::date, 'YYYY-MM-DD'),
        'day', pg_catalog.to_char(days.day_value::date, 'Dy'),
        'count', coalesce(daily.total, 0)
      ) order by days.day_value
    ),
    '[]'::jsonb
  )
  into v_signups
  from pg_catalog.generate_series(current_date - 6, current_date, interval '1 day') as days(day_value)
  left join (
    select created_at::date as created_day, count(*)::integer as total
    from auth.users
    where created_at >= current_date - interval '6 days'
    group by created_at::date
  ) daily on daily.created_day = days.day_value::date;

  return pg_catalog.jsonb_build_object(
    'totalUsers', v_total,
    'activeUsers7d', v_active,
    'newUsers7d', v_new,
    'verifiedUsers', v_verified,
    'unverifiedUsers', v_unverified,
    'suspendedUsers', v_suspended,
    'profiledUsers', v_profiled,
    'completedProfiles', v_complete,
    'aiRequests24h', v_ai_requests,
    'signupsByDay', v_signups,
    'asOf', now()
  );
end;
$function$;

revoke all on function public.get_nerdlyy_admin_dashboard() from public, anon;
grant execute on function public.get_nerdlyy_admin_dashboard() to authenticated;
