-- Accelerate Connect's substring message search without changing its matching semantics.
-- pg_trgm supports the existing leading-wildcard ILIKE predicate.
create extension if not exists pg_trgm with schema extensions;

create index if not exists nerdlyy_connect_messages_content_trgm_idx
  on public.nerdlyy_connect_messages
  using gin (content extensions.gin_trgm_ops)
  where deleted_at is null;
