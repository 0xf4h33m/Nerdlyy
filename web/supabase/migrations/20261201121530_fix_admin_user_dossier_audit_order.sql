-- Correct the quoted JSON alias used by the admin dossier audit aggregation.
-- Expanded, admin-only learner dossier. Never returns auth credentials or secrets.
create or replace function public.get_nerdlyy_admin_user_dossier(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_user auth.users%rowtype;
  v_profile jsonb;
  v_result jsonb;
  v_activity jsonb;
  v_audit jsonb;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'a valid user ID is required' using errcode = '22023';
  end if;

  select * into v_user from auth.users where id = p_user_id;
  if not found then raise exception 'user not found' using errcode = 'P0002'; end if;

  select pg_catalog.to_jsonb(p) into v_profile
  from public.nerdlyy_profiles p where p.user_id = p_user_id;

  select pg_catalog.jsonb_build_object(
    'learningSessions', (select count(*)::integer from public.nerdlyy_sessions s where s.user_id = p_user_id),
    'learningTurns', (select count(*)::integer from public.nerdlyy_turns t where t.user_id = p_user_id),
    'learningMessages', (select count(*)::integer from public.nerdlyy_messages m where m.user_id = p_user_id),
    'learnerObservations', (select count(*)::integer from public.nerdlyy_learner_observations o where o.user_id = p_user_id),
    'subjectProgressUpdatedAt', (select sp.updated_at from public.nerdlyy_subject_progress sp where sp.user_id = p_user_id),
    'testSessions', (select count(*)::integer from public.nerdlyy_test_sessions ts where ts.user_id = p_user_id),
    'testsSubmitted', (select count(*)::integer from public.nerdlyy_test_sessions ts where ts.user_id = p_user_id and ts.status = 'submitted'),
    'averageTestScore', (select round(avg((ts.score / nullif(ts.max_score, 0)) * 100)::numeric, 1) from public.nerdlyy_test_sessions ts where ts.user_id = p_user_id and ts.status = 'submitted' and ts.score is not null),
    'arenaRoomsJoined', (select count(*)::integer from public.nerdlyy_classic_arena_members am where am.user_id = p_user_id),
    'arenaEventsSent', (select count(*)::integer from public.nerdlyy_classic_arena_events ae where ae.sender_user_id = p_user_id),
    'connectMessages', (select count(*)::integer from public.nerdlyy_connect_messages cm where cm.user_id = p_user_id),
    'connectChannels', (select count(*)::integer from public.nerdlyy_connect_memberships cmm where cmm.user_id = p_user_id),
    'aiRequestsAllTime', (select count(*)::integer from public.nerdlyy_ai_request_log q where q.user_id = p_user_id),
    'aiRequests24h', (select count(*)::integer from public.nerdlyy_ai_request_log q where q.user_id = p_user_id and q.requested_at >= now() - interval '24 hours'),
    'aiRequests7d', (select count(*)::integer from public.nerdlyy_ai_request_log q where q.user_id = p_user_id and q.requested_at >= now() - interval '7 days'),
    'aiLastRequestAt', (select max(q.requested_at) from public.nerdlyy_ai_request_log q where q.user_id = p_user_id)
  ) into v_activity;

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(a) order by a."createdAt" desc), '[]'::jsonb)
  into v_audit
  from (
    select l.id, actor.email as "actorEmail", l.action, l.metadata, l.created_at as "createdAt"
    from public.nerdlyy_admin_audit_log l
    left join auth.users actor on actor.id = l.actor_user_id
    where l.target_user_id = p_user_id
    order by l.created_at desc limit 20
  ) a;

  v_result := pg_catalog.jsonb_build_object(
    'id', v_user.id,
    'email', v_user.email,
    'phone', v_user.phone,
    'createdAt', v_user.created_at,
    'updatedAt', v_user.updated_at,
    'lastSignInAt', v_user.last_sign_in_at,
    'emailConfirmedAt', v_user.email_confirmed_at,
    'phoneConfirmedAt', v_user.phone_confirmed_at,
    'confirmedAt', v_user.confirmed_at,
    'bannedUntil', v_user.banned_until,
    'isBanned', (v_user.banned_until is not null and v_user.banned_until > now()),
    'isAdmin', exists(select 1 from public.nerdlyy_admin_allowlist a where a.email = pg_catalog.lower(coalesce(v_user.email, ''))),
    'authProviders', case when pg_catalog.jsonb_typeof(v_user.raw_app_meta_data -> 'providers') = 'array' then v_user.raw_app_meta_data -> 'providers' else pg_catalog.jsonb_build_array(coalesce(v_user.raw_app_meta_data ->> 'provider', 'email')) end,
    'profile', coalesce(v_profile, '{}'::jsonb),
    'publicMetadata', pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
      'displayName', coalesce(v_profile ->> 'display_name', v_user.raw_user_meta_data ->> 'full_name', v_user.raw_user_meta_data ->> 'name'),
      'username', v_user.raw_user_meta_data ->> 'user_name',
      'avatarUrl', coalesce(v_profile ->> 'avatar_url', v_user.raw_user_meta_data ->> 'avatar_url', v_user.raw_user_meta_data ->> 'picture'),
      'bio', v_profile ->> 'bio',
      'interests', v_profile -> 'interests',
      'accentColor', v_profile ->> 'accent_color',
      'profileStyle', v_profile ->> 'profile_style',
      'avatarShape', v_profile ->> 'avatar_shape'
    )),
    'activity', v_activity,
    'adminAudit', v_audit,
    'asOf', now()
  );
  return v_result;
end;
$function$;
revoke all on function public.get_nerdlyy_admin_user_dossier(uuid) from public, anon;
grant execute on function public.get_nerdlyy_admin_user_dossier(uuid) to authenticated;
