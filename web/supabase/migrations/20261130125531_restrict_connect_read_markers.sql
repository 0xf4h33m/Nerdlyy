-- Member rosters are server-read after the API verifies the caller's own
-- membership. Direct learner reads expose only the caller's own read marker.
drop policy if exists "Connect memberships visible to self or channel peers"
  on public.nerdlyy_connect_memberships;
create policy "Connect memberships visible to self or admins"
on public.nerdlyy_connect_memberships
for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_nerdlyy_admin())
);
