-- Learning path creation is server-authoritative. Learners may read their own
-- paths, but cannot insert a row with forged completion or mastery state.
drop policy if exists "Learners create own paths" on public.nerdlyy_learning_paths;
revoke insert, update, delete on public.nerdlyy_learning_paths from public, anon, authenticated;
grant select on public.nerdlyy_learning_paths to authenticated;
grant all on public.nerdlyy_learning_paths to service_role;
