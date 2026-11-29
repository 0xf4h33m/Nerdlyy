create or replace function public.admin_delete_nerdlyy_user(
  p_user_id uuid,
  p_confirm_email text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text;
begin
  if auth.uid() is null or not public.is_nerdlyy_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'cannot delete the current administrator account' using errcode = '42501';
  end if;

  select email into v_email from auth.users where id = p_user_id for update;
  if not found then raise exception 'user not found' using errcode = 'P0002'; end if;
  if exists (
    select 1 from public.nerdlyy_admin_allowlist
    where email = pg_catalog.lower(coalesce(v_email, ''))
  ) then
    raise exception 'administrator accounts cannot be deleted from the user console' using errcode = '42501';
  end if;
  if pg_catalog.lower(pg_catalog.btrim(coalesce(p_confirm_email, '')))
    <> pg_catalog.lower(coalesce(v_email, '')) then
    raise exception 'confirmation email does not match the account' using errcode = '22023';
  end if;

  -- Keep the audit record even though deleting auth.users cascades learner data.
  insert into public.nerdlyy_admin_audit_log (actor_user_id, target_user_id, action, metadata)
  values (auth.uid(), p_user_id, 'user.delete',
    pg_catalog.jsonb_build_object('email', v_email, 'permanent', true));
  delete from auth.users where id = p_user_id;
  return true;
end;
$function$;
revoke all on function public.admin_delete_nerdlyy_user(uuid, text) from public, anon;
grant execute on function public.admin_delete_nerdlyy_user(uuid, text) to authenticated;
