-- Evaluate auth.uid() once per statement instead of once per visited row.
drop policy "Learners create their sessions" on public.nerdlyy_sessions;
create policy "Learners create their sessions" on public.nerdlyy_sessions
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy "Learners read their sessions" on public.nerdlyy_sessions;
create policy "Learners read their sessions" on public.nerdlyy_sessions
for select to authenticated using ((select auth.uid()) = user_id);

drop policy "Learners update their sessions" on public.nerdlyy_sessions;
create policy "Learners update their sessions" on public.nerdlyy_sessions
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy "Learners add their messages" on public.nerdlyy_messages;
create policy "Learners add their messages" on public.nerdlyy_messages
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy "Learners read their messages" on public.nerdlyy_messages;
create policy "Learners read their messages" on public.nerdlyy_messages
for select to authenticated using ((select auth.uid()) = user_id);

drop policy "Learners read their turns" on public.nerdlyy_turns;
create policy "Learners read their turns" on public.nerdlyy_turns
for select to authenticated using ((select auth.uid()) = user_id);

drop policy "Learners manage their observations" on public.nerdlyy_learner_observations;
create policy "Learners manage their observations" on public.nerdlyy_learner_observations
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy "Learners read own path events" on public.nerdlyy_learning_path_events;
create policy "Learners read own path events" on public.nerdlyy_learning_path_events
for select to authenticated using ((select auth.uid()) = user_id);

drop policy "Learners create own paths" on public.nerdlyy_learning_paths;
create policy "Learners create own paths" on public.nerdlyy_learning_paths
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy "Learners read own paths" on public.nerdlyy_learning_paths;
create policy "Learners read own paths" on public.nerdlyy_learning_paths
for select to authenticated using ((select auth.uid()) = user_id);
