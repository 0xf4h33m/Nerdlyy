-- Learner observations contain Brain-generated mastery evidence. All writes now
-- pass through authenticated server routes and the server-only service client.
revoke insert, update, delete on public.nerdlyy_learner_observations
  from public, anon, authenticated;
grant select on public.nerdlyy_learner_observations to authenticated;
grant all on public.nerdlyy_learner_observations to service_role;
