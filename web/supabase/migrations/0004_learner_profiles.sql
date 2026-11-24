create table if not exists public.nerdlyy_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  grade_level text not null default '' check (char_length(grade_level) <= 60),
  preferred_language text not null default '' check (char_length(preferred_language) <= 35),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.nerdlyy_profiles enable row level security;
revoke all on public.nerdlyy_profiles from public, anon, authenticated;
grant select, insert, update on public.nerdlyy_profiles to authenticated;

drop policy if exists "Learners read their profile" on public.nerdlyy_profiles;
create policy "Learners read their profile" on public.nerdlyy_profiles
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Learners create their profile" on public.nerdlyy_profiles;
create policy "Learners create their profile" on public.nerdlyy_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Learners update their profile" on public.nerdlyy_profiles;
create policy "Learners update their profile" on public.nerdlyy_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
