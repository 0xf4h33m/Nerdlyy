-- This function remains attached to its PostgreSQL event trigger. It is not an
-- application RPC, so only database-owned roles should retain direct execute access.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
