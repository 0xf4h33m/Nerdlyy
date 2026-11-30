-- Admin access requires the current authenticated account to own a verified,
-- active email address that is explicitly present in the platform allowlist.
create or replace function public.is_nerdlyy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from auth.users as u
    join public.nerdlyy_admin_allowlist as a
      on a.email = pg_catalog.lower(u.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and a.email = pg_catalog.lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$function$;

revoke all on function public.is_nerdlyy_admin() from public, anon;
grant execute on function public.is_nerdlyy_admin() to authenticated, service_role;
