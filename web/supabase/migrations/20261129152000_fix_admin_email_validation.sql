-- Fix the email-domain separator in admin allowlist validation.
-- Use a character class for the literal dot so SQL and regex escaping cannot disagree.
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
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or pg_catalog.char_length(v_email) > 254 then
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
    if not found then
      raise exception 'administrator email not found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.nerdlyy_admin_audit_log (actor_user_id, action, metadata)
  values (
    auth.uid(),
    case when p_grant then 'admin.grant' else 'admin.revoke' end,
    pg_catalog.jsonb_build_object('email', v_email)
  );
  return true;
end;
$function$;

revoke all on function public.admin_set_nerdlyy_admin_email(text, boolean) from public, anon;
grant execute on function public.admin_set_nerdlyy_admin_email(text, boolean) to authenticated;
