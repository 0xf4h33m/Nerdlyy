-- Extend the existing Brain learner-observation store in place. No parallel
-- memory tables are introduced; existing rows remain user-owned and intact.
alter table public.nerdlyy_learner_observations
  add column if not exists category text not null default 'knowledge',
  add column if not exists scope_type text not null default 'user',
  add column if not exists scope_id text,
  add column if not exists origin text not null default 'system',
  add column if not exists updated_at timestamptz not null default now();

alter table public.nerdlyy_learner_observations
  drop constraint if exists nerdlyy_learner_observations_category_check,
  add constraint nerdlyy_learner_observations_category_check
    check (category in ('user_profile', 'knowledge', 'project_goal', 'conversation')),
  drop constraint if exists nerdlyy_learner_observations_scope_type_check,
  add constraint nerdlyy_learner_observations_scope_type_check
    check (scope_type in ('user', 'project', 'conversation', 'product')),
  drop constraint if exists nerdlyy_learner_observations_origin_check,
  add constraint nerdlyy_learner_observations_origin_check
    check (origin in ('explicit', 'inferred', 'system')),
  drop constraint if exists nerdlyy_learner_observations_scope_id_length_check,
  add constraint nerdlyy_learner_observations_scope_id_length_check
    check (scope_id is null or char_length(scope_id) between 1 and 128);

create index if not exists nerdlyy_learner_observations_retrieval
  on public.nerdlyy_learner_observations
  (application_id, tenant_id, user_id, category, scope_type, scope_id, updated_at desc);

-- Existing RLS remains the security boundary: every read/write is constrained
-- to auth.uid() = user_id. Keep the same authenticated CRUD grants and service role.
