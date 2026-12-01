-- Keep feedback RLS checks statement-scoped and avoid duplicate permissive
-- SELECT policies while preserving owner and verified-admin visibility.
drop policy if exists "feedback: admins read all" on public.feedback;
drop policy if exists "feedback: owner reads own" on public.feedback;
create policy "feedback: owner or admin reads"
  on public.feedback
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select public.is_nerdlyy_admin())
  );

-- auth.uid() is evaluated once per statement rather than once per inserted row.
drop policy if exists "feedback: anyone can report" on public.feedback;
create policy "feedback: anyone can report"
  on public.feedback
  for insert
  to anon, authenticated
  with check (
    char_length(message) between 10 and 4000
    and (user_id is null or user_id = (select auth.uid()))
    and status = 'open'
    and char_length(coalesce(page, '')) <= 300
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(contact_method, '')) <= 40
    and char_length(coalesce(contact_value, '')) <= 254
  );
