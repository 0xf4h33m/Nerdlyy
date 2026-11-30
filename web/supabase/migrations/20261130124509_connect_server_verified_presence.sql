-- Presence is derived from a verified server session, not client-supplied
-- Realtime presence keys or payload fields.
create table if not exists public.nerdlyy_connect_presence (
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

create index if not exists nerdlyy_connect_presence_channel_seen_idx
  on public.nerdlyy_connect_presence (channel_id, last_seen_at desc);

alter table public.nerdlyy_connect_presence enable row level security;
revoke all on table public.nerdlyy_connect_presence from public, anon, authenticated;
grant all on table public.nerdlyy_connect_presence to service_role;
