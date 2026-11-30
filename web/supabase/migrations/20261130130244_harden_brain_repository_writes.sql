-- Brain persistence is server-authoritative. The app uses the authenticated
-- client for scoped reads and a server-only service-role client for all writes.
drop policy if exists "Learners create their sessions" on public.nerdlyy_sessions;
drop policy if exists "Learners update their sessions" on public.nerdlyy_sessions;
drop policy if exists "Learners add their messages" on public.nerdlyy_messages;
drop policy if exists "Learners manage their observations" on public.nerdlyy_learner_observations;
drop policy if exists "Learners read their sessions" on public.nerdlyy_sessions;
drop policy if exists "Learners read their messages" on public.nerdlyy_messages;
drop policy if exists "Learners read their turns" on public.nerdlyy_turns;

create policy "Learners read their sessions"
on public.nerdlyy_sessions for select to authenticated
using (
  (select auth.uid()) = user_id
  and application_id = 'nerdlyy-web'
  and tenant_id = 'default'
);
create policy "Learners read their messages"
on public.nerdlyy_messages for select to authenticated
using (
  (select auth.uid()) = user_id
  and application_id = 'nerdlyy-web'
  and tenant_id = 'default'
);
create policy "Learners read their turns"
on public.nerdlyy_turns for select to authenticated
using (
  (select auth.uid()) = user_id
  and application_id = 'nerdlyy-web'
  and tenant_id = 'default'
);
create policy "Learners read their observations"
on public.nerdlyy_learner_observations for select to authenticated
using (
  (select auth.uid()) = user_id
  and application_id = 'nerdlyy-web'
  and tenant_id = 'default'
);

revoke insert, update, delete on public.nerdlyy_sessions
  from public, anon, authenticated;
revoke insert, update, delete on public.nerdlyy_messages
  from public, anon, authenticated;
revoke insert, update, delete on public.nerdlyy_learner_observations
  from public, anon, authenticated;
revoke all on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb)
  from public, anon, authenticated;

grant select on public.nerdlyy_sessions, public.nerdlyy_messages,
  public.nerdlyy_turns, public.nerdlyy_learner_observations to authenticated;
grant all on public.nerdlyy_sessions, public.nerdlyy_messages,
  public.nerdlyy_turns, public.nerdlyy_learner_observations to service_role;
grant execute on function public.commit_nerdlyy_turn(text,text,uuid,text,jsonb,jsonb)
  to service_role;
