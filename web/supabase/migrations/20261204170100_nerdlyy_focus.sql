-- Nerdlyy Focus: private planning and study-session records.
-- Focus is deliberately separate from learning mastery, XP and achievement records.

create table if not exists public.nerdlyy_focus_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  subject text not null default 'general' check (subject in ('physics','mathematics','computer_science','general','custom')),
  goal_type text not null default 'custom' check (goal_type in ('daily','weekly','monthly','long_term','custom')),
  start_date date not null default current_date,
  target_date date,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'active' check (status in ('active','paused','completed','archived')),
  estimated_minutes integer check (estimated_minutes between 1 and 100000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (target_date is null or target_date >= start_date),
  unique (id, user_id)
);

create index if not exists nerdlyy_focus_goals_owner_status_deadline
  on public.nerdlyy_focus_goals(user_id, status, target_date, updated_at desc);

create table if not exists public.nerdlyy_focus_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  description text not null default '' check (char_length(description) <= 1000),
  position integer not null default 0 check (position between 0 and 1000),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, goal_id, user_id),
  foreign key (goal_id, user_id) references public.nerdlyy_focus_goals(id, user_id) on delete cascade
);

create index if not exists nerdlyy_focus_milestones_goal_order
  on public.nerdlyy_focus_milestones(user_id, goal_id, position, created_at);

create table if not exists public.nerdlyy_focus_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid,
  milestone_id uuid,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  description text not null default '' check (char_length(description) <= 2000),
  notes text not null default '' check (char_length(notes) <= 2000),
  subject text not null default 'general' check (subject in ('physics','mathematics','computer_science','general','custom')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'open' check (status in ('open','completed')),
  due_at timestamptz,
  scheduled_start_at timestamptz,
  scheduled_end_at timestamptz,
  estimated_minutes integer check (estimated_minutes between 1 and 720),
  position integer not null default 0 check (position between 0 and 10000),
  resource_type text check (resource_type in ('lesson','lab','assessment','classroom','other')),
  resource_id text check (resource_id is null or char_length(resource_id) <= 120),
  resource_url text check (
    resource_url is null or (
      char_length(resource_url) <= 240 and resource_url like '/%' and
      resource_url not like '//%' and
      (resource_url like '/physics/%' or resource_url like '/maths/%' or
       resource_url like '/computer/%' or resource_url = '/test-yourself' or
       resource_url like '/test-yourself/%' or resource_url = '/classroom' or
       resource_url like '/labs/%')
    )
  ),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check ((scheduled_start_at is null) = (scheduled_end_at is null)),
  check (scheduled_end_at is null or scheduled_end_at > scheduled_start_at),
  foreign key (goal_id, user_id) references public.nerdlyy_focus_goals(id, user_id) on delete cascade,
  foreign key (milestone_id, goal_id, user_id) references public.nerdlyy_focus_milestones(id, goal_id, user_id) on delete set null (milestone_id),
  check (milestone_id is null or goal_id is not null)
);

create index if not exists nerdlyy_focus_tasks_owner_status_due
  on public.nerdlyy_focus_tasks(user_id, status, due_at, position);
create index if not exists nerdlyy_focus_tasks_goal_order
  on public.nerdlyy_focus_tasks(user_id, goal_id, position, created_at);
create index if not exists nerdlyy_focus_tasks_schedule
  on public.nerdlyy_focus_tasks(user_id, scheduled_start_at)
  where scheduled_start_at is not null;

create table if not exists public.nerdlyy_focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid,
  task_id uuid,
  session_type text not null check (session_type in ('focus','short_break','long_break','custom','stopwatch')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  planned_seconds integer not null default 1500 check (planned_seconds between 0 and 21600),
  elapsed_seconds integer not null default 0 check (elapsed_seconds between 0 and 21600),
  running_since timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.nerdlyy_focus_goals(id, user_id) on delete set null (goal_id),
  foreign key (task_id, user_id) references public.nerdlyy_focus_tasks(id, user_id) on delete set null (task_id),
  check ((status = 'active' and running_since is not null and ended_at is null)
      or (status = 'paused' and running_since is null and ended_at is null)
      or (status in ('completed','cancelled') and running_since is null and ended_at is not null))
);

create unique index if not exists nerdlyy_focus_one_open_session_per_user
  on public.nerdlyy_focus_sessions(user_id)
  where status in ('active','paused');
create index if not exists nerdlyy_focus_sessions_owner_started
  on public.nerdlyy_focus_sessions(user_id, started_at desc);
create index if not exists nerdlyy_focus_sessions_goal_started
  on public.nerdlyy_focus_sessions(user_id, goal_id, started_at desc);

alter table public.nerdlyy_focus_goals enable row level security;
alter table public.nerdlyy_focus_milestones enable row level security;
alter table public.nerdlyy_focus_tasks enable row level security;
alter table public.nerdlyy_focus_sessions enable row level security;

drop policy if exists "Focus goals are private to their owner" on public.nerdlyy_focus_goals;
create policy "Focus goals are private to their owner" on public.nerdlyy_focus_goals
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Focus milestones are private to their owner" on public.nerdlyy_focus_milestones;
create policy "Focus milestones are private to their owner" on public.nerdlyy_focus_milestones
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Focus tasks are private to their owner" on public.nerdlyy_focus_tasks;
create policy "Focus tasks are private to their owner" on public.nerdlyy_focus_tasks
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Focus sessions are private to their owner" on public.nerdlyy_focus_sessions;
create policy "Focus sessions are private to their owner" on public.nerdlyy_focus_sessions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.nerdlyy_focus_goals, public.nerdlyy_focus_milestones,
  public.nerdlyy_focus_tasks, public.nerdlyy_focus_sessions from public, anon;
grant select, insert, update, delete on public.nerdlyy_focus_goals,
  public.nerdlyy_focus_milestones, public.nerdlyy_focus_tasks,
  public.nerdlyy_focus_sessions to authenticated;
grant all on public.nerdlyy_focus_goals, public.nerdlyy_focus_milestones,
  public.nerdlyy_focus_tasks, public.nerdlyy_focus_sessions to service_role;
