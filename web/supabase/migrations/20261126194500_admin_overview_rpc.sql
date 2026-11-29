create or replace function public.get_nerdlyy_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  return pg_catalog.jsonb_build_object(
    'accounts', (select pg_catalog.count(*) from auth.users),
    'profiles', (select pg_catalog.count(*) from public.nerdlyy_profiles),
    'sessions', (select pg_catalog.count(*) from public.nerdlyy_sessions),
    'lessonTurns', (select pg_catalog.count(*) from public.nerdlyy_turns),
    'aiRequestsToday', (
      select pg_catalog.count(*)
      from public.nerdlyy_ai_request_log
      where requested_at >= pg_catalog.now() - interval '1 day'
    ),
    'adminEmails', coalesce(
      (select pg_catalog.jsonb_agg(a.email order by a.email)
       from public.nerdlyy_admin_allowlist as a),
      '[]'::jsonb
    ),
    'asOf', pg_catalog.now()
  );
end;
$function$;

revoke all on function public.get_nerdlyy_admin_overview() from public, anon;
grant execute on function public.get_nerdlyy_admin_overview() to authenticated;
