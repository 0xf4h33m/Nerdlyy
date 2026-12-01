-- Cover the feedback.user_id foreign key and owner-scoped RLS lookups.
create index if not exists feedback_user_id_idx
  on public.feedback (user_id);
