-- Rich, filterable admin user directory. The RPC returns only safe account/profile/activity fields.
create or replace function public.get_nerdlyy_admin_user_directory(
  p_query text default '', p_status text default 'all', p_role text default 'all',
  p_verification text default 'all', p_provider text default 'all', p_sort text default 'newest',
  p_limit integer default 25, p_offset integer default 0
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare
  v_query text := pg_catalog.left(pg_catalog.lower(pg_catalog.btrim(coalesce(p_query, ''))), 100);
  v_status text := case when p_status in ('active','suspended') then p_status else 'all' end;
  v_role text := case when p_role in ('admin','learner') then p_role else 'all' end;
  v_verification text := case when p_verification in ('verified','unverified') then p_verification else 'all' end;
  v_provider text := case when p_provider in ('google','email','github','apple') then p_provider else 'all' end;
  v_sort text := case when p_sort in ('oldest','recent','ai') then p_sort else 'newest' end;
  v_limit integer := greatest(1, least(coalesce(p_limit,25),100));
  v_offset integer := greatest(0, least(coalesce(p_offset,0),100000));
  v_total integer;
  v_users jsonb;
  v_stats jsonb;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  with directory as (
    select u.id, u.email,
      coalesce(nullif(pg_catalog.left(pg_catalog.btrim(p.display_name),80),''), nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'full_name'),80),''), nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'name'),80),''), 'Learner') as display_name,
      coalesce(
        case when p.avatar_url like 'https://%' and pg_catalog.char_length(p.avatar_url) <= 900 then p.avatar_url end,
        case when coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture','') like 'https://%' and pg_catalog.char_length(coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture','')) <= 900 then coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture') end
      ) as avatar_url,
      p.grade_level, p.preferred_language, p.updated_at as profile_updated_at, p.bio,
      u.phone, u.phone_confirmed_at, u.created_at, u.last_sign_in_at, u.email_confirmed_at, u.banned_until,
      (u.banned_until is not null and u.banned_until > now()) as is_suspended,
      exists(select 1 from public.nerdlyy_admin_allowlist a where a.email = pg_catalog.lower(coalesce(u.email,''))) as is_admin,
      case when pg_catalog.jsonb_typeof(u.raw_app_meta_data -> 'providers') = 'array' then u.raw_app_meta_data -> 'providers' else pg_catalog.jsonb_build_array(coalesce(u.raw_app_meta_data ->> 'provider','email')) end as providers,
      (select count(*)::integer from public.nerdlyy_ai_request_log q where q.user_id=u.id and q.requested_at >= now()-interval '24 hours') as ai_24h,
      (select count(*)::integer from public.nerdlyy_sessions s where s.user_id=u.id) as learning_sessions,
      (select count(*)::integer from public.nerdlyy_test_sessions t where t.user_id=u.id and t.status='submitted') as tests_submitted,
      (select round(avg((t.score / nullif(t.max_score,0))*100)::numeric,1) from public.nerdlyy_test_sessions t where t.user_id=u.id and t.status='submitted' and t.score is not null) as average_test_score,
      (select count(*)::integer from public.nerdlyy_connect_messages m where m.user_id=u.id) as connect_messages
    from auth.users u left join public.nerdlyy_profiles p on p.user_id=u.id
  ), filtered as (
    select * from directory d where
      (v_query='' or pg_catalog.lower(coalesce(d.email,'')) like '%'||v_query||'%' or d.id::text like '%'||v_query||'%' or pg_catalog.lower(d.display_name) like '%'||v_query||'%' or pg_catalog.lower(coalesce(d.grade_level,'')) like '%'||v_query||'%')
      and (v_status='all' or (v_status='suspended' and d.is_suspended) or (v_status='active' and not d.is_suspended))
      and (v_role='all' or (v_role='admin' and d.is_admin) or (v_role='learner' and not d.is_admin))
      and (v_verification='all' or (v_verification='verified' and d.email_confirmed_at is not null) or (v_verification='unverified' and d.email_confirmed_at is null))
      and (v_provider='all' or d.providers ? v_provider)
  )
  select count(*)::integer into v_total from filtered;
  with directory as (
    select u.id, u.email,
      coalesce(nullif(pg_catalog.left(pg_catalog.btrim(p.display_name),80),''), nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'full_name'),80),''), nullif(pg_catalog.left(pg_catalog.btrim(u.raw_user_meta_data ->> 'name'),80),''), 'Learner') as display_name,
      coalesce(
        case when p.avatar_url like 'https://%' and pg_catalog.char_length(p.avatar_url) <= 900 then p.avatar_url end,
        case when coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture','') like 'https://%' and pg_catalog.char_length(coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture','')) <= 900 then coalesce(u.raw_user_meta_data ->> 'avatar_url',u.raw_user_meta_data ->> 'picture') end
      ) as avatar_url,
      p.grade_level, p.preferred_language, p.updated_at as profile_updated_at, p.bio, u.phone, u.phone_confirmed_at,
      u.created_at, u.last_sign_in_at, u.email_confirmed_at, u.banned_until,
      (u.banned_until is not null and u.banned_until > now()) as is_suspended,
      exists(select 1 from public.nerdlyy_admin_allowlist a where a.email=pg_catalog.lower(coalesce(u.email,''))) as is_admin,
      case when pg_catalog.jsonb_typeof(u.raw_app_meta_data -> 'providers')='array' then u.raw_app_meta_data -> 'providers' else pg_catalog.jsonb_build_array(coalesce(u.raw_app_meta_data ->> 'provider','email')) end as providers,
      (select count(*)::integer from public.nerdlyy_ai_request_log q where q.user_id=u.id and q.requested_at>=now()-interval '24 hours') as ai_24h,
      (select count(*)::integer from public.nerdlyy_sessions s where s.user_id=u.id) as learning_sessions,
      (select count(*)::integer from public.nerdlyy_test_sessions t where t.user_id=u.id and t.status='submitted') as tests_submitted,
      (select round(avg((t.score / nullif(t.max_score,0))*100)::numeric,1) from public.nerdlyy_test_sessions t where t.user_id=u.id and t.status='submitted' and t.score is not null) as average_test_score,
      (select count(*)::integer from public.nerdlyy_connect_messages m where m.user_id=u.id) as connect_messages
    from auth.users u left join public.nerdlyy_profiles p on p.user_id=u.id
  ), filtered as (
    select * from directory d where
      (v_query='' or pg_catalog.lower(coalesce(d.email,'')) like '%'||v_query||'%' or d.id::text like '%'||v_query||'%' or pg_catalog.lower(d.display_name) like '%'||v_query||'%' or pg_catalog.lower(coalesce(d.grade_level,'')) like '%'||v_query||'%')
      and (v_status='all' or (v_status='suspended' and d.is_suspended) or (v_status='active' and not d.is_suspended))
      and (v_role='all' or (v_role='admin' and d.is_admin) or (v_role='learner' and not d.is_admin))
      and (v_verification='all' or (v_verification='verified' and d.email_confirmed_at is not null) or (v_verification='unverified' and d.email_confirmed_at is null))
      and (v_provider='all' or d.providers ? v_provider)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',f.id,'email',f.email,'displayName',f.display_name,'avatarUrl',f.avatar_url,
    'gradeLevel',f.grade_level,'preferredLanguage',f.preferred_language,'profileUpdatedAt',f.profile_updated_at,'phone',f.phone,'phoneConfirmedAt',f.phone_confirmed_at,
    'authProviders',f.providers,'createdAt',f.created_at,'lastSignInAt',f.last_sign_in_at,'emailConfirmedAt',f.email_confirmed_at,'bannedUntil',f.banned_until,
    'banned',f.is_suspended,'isAdmin',f.is_admin,'aiRequests24h',f.ai_24h,'learningSessions',f.learning_sessions,
    'testsSubmitted',f.tests_submitted,'averageTestScore',f.average_test_score,'connectMessages',f.connect_messages,'profileBio',f.bio
  ) order by
    case when v_sort='oldest' then f.created_at end asc,
    case when v_sort='recent' then f.last_sign_in_at end desc nulls last,
    case when v_sort='ai' then f.ai_24h end desc,
    case when v_sort='newest' then f.created_at end desc,
    f.id), '[]'::jsonb)
  into v_users from (
    select * from directory d where
      (v_query='' or pg_catalog.lower(coalesce(d.email,'')) like '%'||v_query||'%' or d.id::text like '%'||v_query||'%' or pg_catalog.lower(d.display_name) like '%'||v_query||'%' or pg_catalog.lower(coalesce(d.grade_level,'')) like '%'||v_query||'%')
      and (v_status='all' or (v_status='suspended' and d.is_suspended) or (v_status='active' and not d.is_suspended))
      and (v_role='all' or (v_role='admin' and d.is_admin) or (v_role='learner' and not d.is_admin))
      and (v_verification='all' or (v_verification='verified' and d.email_confirmed_at is not null) or (v_verification='unverified' and d.email_confirmed_at is null))
      and (v_provider='all' or d.providers ? v_provider)
    order by case when v_sort='oldest' then d.created_at end asc, case when v_sort='recent' then d.last_sign_in_at end desc nulls last, case when v_sort='ai' then d.ai_24h end desc, case when v_sort='newest' then d.created_at end desc, d.id
    limit v_limit offset v_offset
  ) f;
  select jsonb_build_object(
    'total',count(*)::integer,
    'active7d',count(*) filter(where u.last_sign_in_at>=now()-interval '7 days')::integer,
    'suspended',count(*) filter(where u.banned_until>now())::integer,
    'verified',count(*) filter(where u.email_confirmed_at is not null)::integer,
    'unverified',count(*) filter(where u.email_confirmed_at is null)::integer,
    'new7d',count(*) filter(where u.created_at>=now()-interval '7 days')::integer,
    'profilesComplete',(select count(*)::integer from auth.users a left join public.nerdlyy_profiles p on p.user_id=a.id where nullif(pg_catalog.btrim(p.display_name),'') is not null and nullif(pg_catalog.btrim(p.grade_level),'') is not null and nullif(pg_catalog.btrim(p.preferred_language),'') is not null)
  ) into v_stats from auth.users u;
  return jsonb_build_object('users',v_users,'totalUsers',v_total,'limit',v_limit,'offset',v_offset,'stats',v_stats,'asOf',now());
end;
$function$;
revoke all on function public.get_nerdlyy_admin_user_directory(text,text,text,text,text,text,integer,integer) from public, anon;
grant execute on function public.get_nerdlyy_admin_user_directory(text,text,text,text,text,text,integer,integer) to authenticated;
