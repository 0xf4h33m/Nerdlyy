-- Student feedback inbox: bug reports, ideas and other messages.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  kind text not null default 'other' check (kind in ('bug','idea','other')),
  message text not null check (char_length(message) between 10 and 4000),
  page text not null default '' check (char_length(page) <= 300),
  email text not null default '' check (char_length(email) <= 254),
  contact_method text not null default '' check (char_length(contact_method) <= 40),
  contact_value text not null default '' check (char_length(contact_value) <= 254),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create index if not exists feedback_created_idx on public.feedback (created_at desc);
create index if not exists feedback_status_created_idx on public.feedback (status, created_at desc);
alter table public.feedback enable row level security;

drop policy if exists "feedback: anyone can report" on public.feedback;
create policy "feedback: anyone can report" on public.feedback
  for insert to anon, authenticated
  with check (
    char_length(message) between 10 and 4000
    and (user_id is null or user_id = auth.uid())
    and status = 'open'
    and char_length(coalesce(page, '')) <= 300
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(contact_method, '')) <= 40
    and char_length(coalesce(contact_value, '')) <= 254
  );

drop policy if exists "feedback: owner reads own" on public.feedback;
create policy "feedback: owner reads own" on public.feedback
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "feedback: admins read all" on public.feedback;
create policy "feedback: admins read all" on public.feedback
  for select to authenticated using (public.is_nerdlyy_admin());

drop policy if exists "feedback: admins close/reopen" on public.feedback;
create policy "feedback: admins close/reopen" on public.feedback
  for update to authenticated using (public.is_nerdlyy_admin())
  with check (public.is_nerdlyy_admin());

grant insert on public.feedback to anon, authenticated;
grant select, update on public.feedback to authenticated;
