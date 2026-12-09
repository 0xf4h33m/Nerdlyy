-- Allow legitimate long focus/stopwatch sessions without silently truncating at six hours.
-- PostgreSQL integer columns already impose the safe upper bound (2,147,483,647).
alter table public.nerdlyy_focus_sessions
  drop constraint if exists nerdlyy_focus_sessions_elapsed_seconds_check;

alter table public.nerdlyy_focus_sessions
  add constraint nerdlyy_focus_sessions_elapsed_seconds_check
  check (elapsed_seconds >= 0);
