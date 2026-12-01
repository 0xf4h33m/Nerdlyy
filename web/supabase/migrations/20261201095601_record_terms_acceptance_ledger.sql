-- Persist a server-timestamped, append-only record when an account accepts
-- a specific Terms of Service version during email or Google signup.
create table if not exists public.nerdlyy_legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null
    check (document_type in ('terms_of_service')),
  document_version text not null
    check (char_length(document_version) between 1 and 40),
  accepted_at timestamptz not null default statement_timestamp(),
  acceptance_source text not null default 'unknown'
    check (char_length(acceptance_source) between 1 and 40),
  created_at timestamptz not null default statement_timestamp(),
  constraint nerdlyy_legal_acceptances_user_document_version_key
    unique (user_id, document_type, document_version)
);

comment on table public.nerdlyy_legal_acceptances is
  'Server-recorded acceptance events for Nerdlyy legal documents. Rows are not client-readable or client-writable.';
comment on column public.nerdlyy_legal_acceptances.accepted_at is
  'Database timestamp when the Auth metadata acceptance event was observed.';

alter table public.nerdlyy_legal_acceptances enable row level security;
revoke all on table public.nerdlyy_legal_acceptances from public, anon, authenticated;
grant select, insert on table public.nerdlyy_legal_acceptances to service_role;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.record_nerdlyy_terms_acceptance()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_version text;
  v_source text;
begin
  if coalesce(new.raw_user_meta_data ->> 'terms_accepted', 'false') <> 'true' then
    return new;
  end if;

  v_version := nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'terms_version'), '');
  if v_version is null or pg_catalog.char_length(v_version) > 40 then
    return new;
  end if;

  v_source := coalesce(
    nullif(pg_catalog.left(pg_catalog.btrim(new.raw_app_meta_data ->> 'provider'), 40), ''),
    'unknown'
  );

  insert into public.nerdlyy_legal_acceptances (
    user_id,
    document_type,
    document_version,
    accepted_at,
    acceptance_source
  )
  values (
    new.id,
    'terms_of_service',
    v_version,
    statement_timestamp(),
    v_source
  )
  on conflict (user_id, document_type, document_version) do nothing;

  return new;
end;
$function$;

revoke all on function private.record_nerdlyy_terms_acceptance() from public, anon, authenticated;

drop trigger if exists on_auth_user_terms_acceptance on auth.users;
create trigger on_auth_user_terms_acceptance
  after insert or update of raw_user_meta_data on auth.users
  for each row
  execute function private.record_nerdlyy_terms_acceptance();
