-- The legal acceptance ledger is append-only: even service_role can only read it.
revoke all on table public.nerdlyy_legal_acceptances from public, anon, authenticated, service_role;
grant select on table public.nerdlyy_legal_acceptances to service_role;
