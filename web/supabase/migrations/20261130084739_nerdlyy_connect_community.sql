-- Nerdlyy Connect: community schema and server-enforced access model.
-- All writes are performed by the authenticated Edge Function using the service role.
-- Browser roles receive read-only access guarded by membership-aware RLS.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

-- Community-facing identity is isolated from the general learner profile.
-- It is written only by the moderation Edge Function, never by browser clients.
create table if not exists public.nerdlyy_connect_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  username text not null check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  bio text not null default '' check (char_length(bio) <= 240),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  updated_at timestamptz not null default now()
);
create unique index if not exists nerdlyy_connect_profiles_username_unique
  on public.nerdlyy_connect_profiles (lower(username));
alter table public.nerdlyy_connect_profiles enable row level security;
revoke all on public.nerdlyy_connect_profiles from public, anon, authenticated;
grant all on public.nerdlyy_connect_profiles to service_role;

create table if not exists public.nerdlyy_connect_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_connect_channels (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.nerdlyy_connect_categories(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 300),
  visibility text not null default 'public' check (visibility in ('public','private')),
  is_announcement boolean not null default false,
  is_read_only boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_connect_memberships (
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','moderator')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

create table if not exists public.nerdlyy_connect_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  client_nonce uuid not null,
  parent_message_id uuid,
  content text not null check (char_length(content) between 1 and 4000),
  mentions uuid[] not null default '{}',
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, client_nonce),
  constraint nerdlyy_connect_messages_parent_fk
    foreign key (parent_message_id) references public.nerdlyy_connect_messages(id) on delete set null,
  constraint nerdlyy_connect_messages_not_self_parent check (parent_message_id is null or parent_message_id <> id),
  constraint nerdlyy_connect_messages_mentions_count check (cardinality(mentions) <= 20)
);

create index if not exists nerdlyy_connect_messages_channel_cursor
  on public.nerdlyy_connect_messages (channel_id, created_at desc, id desc)
  where deleted_at is null;
create index if not exists nerdlyy_connect_messages_user_channel_time
  on public.nerdlyy_connect_messages (user_id, channel_id, created_at desc) where deleted_at is null;
create index if not exists nerdlyy_connect_messages_parent
  on public.nerdlyy_connect_messages (parent_message_id, created_at asc)
  where parent_message_id is not null and deleted_at is null;
create index if not exists nerdlyy_connect_memberships_user
  on public.nerdlyy_connect_memberships (user_id, joined_at desc);
create index if not exists nerdlyy_connect_channels_category
  on public.nerdlyy_connect_channels (category_id, is_archived, slug);

create table if not exists public.nerdlyy_connect_reactions (
  message_id uuid not null references public.nerdlyy_connect_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍','❤️','😂','🎉','🤔','💡','👏')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create table if not exists public.nerdlyy_connect_pins (
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  message_id uuid not null references public.nerdlyy_connect_messages(id) on delete cascade,
  pinned_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (channel_id, message_id)
);

create table if not exists public.nerdlyy_connect_attachments (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  message_id uuid references public.nerdlyy_connect_messages(id) on delete cascade,
  uploader_id uuid not null references auth.users(id) on delete restrict,
  storage_path text not null unique,
  original_name text not null check (char_length(original_name) between 1 and 180),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  scan_status text not null default 'quarantined' check (scan_status in ('quarantined','scanning','approved','rejected')),
  scan_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_connect_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.nerdlyy_connect_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete restrict,
  reported_user_id uuid references auth.users(id) on delete set null,
  message_id uuid references public.nerdlyy_connect_messages(id) on delete set null,
  channel_id uuid references public.nerdlyy_connect_channels(id) on delete set null,
  reason text not null check (reason in ('abuse','harassment','spam','threat','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_connect_moderators (
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

create table if not exists public.nerdlyy_connect_moderation_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  channel_id uuid references public.nerdlyy_connect_channels(id) on delete set null,
  message_hash text not null check (message_hash ~ '^[a-f0-9]{64}$'),
  decision text not null check (decision in ('approved','rejected','uncertain','unavailable')),
  language text,
  language_confidence numeric(4,3),
  categories text[] not null default '{}',
  provider text not null default 'groq',
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_connect_moderation_user_time
  on public.nerdlyy_connect_moderation_events (user_id, created_at desc);
create index if not exists nerdlyy_connect_reports_status_time
  on public.nerdlyy_connect_reports (status, created_at desc);

create table if not exists public.nerdlyy_connect_restrictions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_until timestamptz,
  chat_banned boolean not null default false,
  reason text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_connect_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel_id uuid references public.nerdlyy_connect_channels(id) on delete cascade,
  message_id uuid references public.nerdlyy_connect_messages(id) on delete cascade,
  kind text not null check (kind in ('mention','reply','announcement','moderation')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 240),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_connect_notifications_user_time
  on public.nerdlyy_connect_notifications (user_id, created_at desc);

create table if not exists public.nerdlyy_connect_rate_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_connect_rate_events_window
  on public.nerdlyy_connect_rate_events (user_id, action, created_at desc);

create or replace function private.nerdlyy_connect_is_member(p_channel_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.nerdlyy_connect_memberships m
    join public.nerdlyy_connect_channels c on c.id = m.channel_id
    where m.channel_id = p_channel_id and m.user_id = p_user_id
      and c.is_archived = false
  );
$$;
revoke all on function private.nerdlyy_connect_is_member(uuid, uuid) from public, anon;
grant execute on function private.nerdlyy_connect_is_member(uuid, uuid) to authenticated, service_role;

create or replace function private.nerdlyy_connect_users_blocked(p_viewer uuid, p_author uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.nerdlyy_connect_blocks b
    where (b.blocker_id = p_viewer and b.blocked_id = p_author)
       or (b.blocker_id = p_author and b.blocked_id = p_viewer)
  );
$$;
revoke all on function private.nerdlyy_connect_users_blocked(uuid, uuid) from public, anon;
grant execute on function private.nerdlyy_connect_users_blocked(uuid, uuid) to authenticated, service_role;

create or replace function private.nerdlyy_connect_is_moderator(p_channel_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_nerdlyy_admin() or exists (
    select 1 from public.nerdlyy_connect_moderators m
    where m.channel_id = p_channel_id and m.user_id = p_user_id
  );
$$;
revoke all on function private.nerdlyy_connect_is_moderator(uuid, uuid) from public, anon;
grant execute on function private.nerdlyy_connect_is_moderator(uuid, uuid) to authenticated, service_role;

-- Public community cards expose only intentionally public profile fields.
create or replace view public.nerdlyy_connect_profile_cards
with (security_invoker = false)
as
select u.id as user_id,
       coalesce(cp.display_name, 'Learner') as display_name,
       case when p.avatar_url like 'https://%' and char_length(p.avatar_url) <= 900 then p.avatar_url else null end as avatar_url,
       cp.username as community_username,
       coalesce(cp.bio, '') as community_bio,
       coalesce(cp.interests, '{}'::text[]) as community_interests
from auth.users u
left join public.nerdlyy_profiles p on p.user_id = u.id
left join public.nerdlyy_connect_profiles cp on cp.user_id = u.id;
revoke all on public.nerdlyy_connect_profile_cards from public, anon;
grant select on public.nerdlyy_connect_profile_cards to authenticated;

alter table public.nerdlyy_connect_categories enable row level security;
alter table public.nerdlyy_connect_channels enable row level security;
alter table public.nerdlyy_connect_memberships enable row level security;
alter table public.nerdlyy_connect_messages enable row level security;
alter table public.nerdlyy_connect_reactions enable row level security;
alter table public.nerdlyy_connect_pins enable row level security;
alter table public.nerdlyy_connect_attachments enable row level security;
alter table public.nerdlyy_connect_blocks enable row level security;
alter table public.nerdlyy_connect_reports enable row level security;
alter table public.nerdlyy_connect_moderators enable row level security;
alter table public.nerdlyy_connect_moderation_events enable row level security;
alter table public.nerdlyy_connect_restrictions enable row level security;
alter table public.nerdlyy_connect_notifications enable row level security;
alter table public.nerdlyy_connect_rate_events enable row level security;

revoke all on public.nerdlyy_connect_categories, public.nerdlyy_connect_channels,
  public.nerdlyy_connect_memberships, public.nerdlyy_connect_messages,
  public.nerdlyy_connect_reactions, public.nerdlyy_connect_pins,
  public.nerdlyy_connect_attachments, public.nerdlyy_connect_blocks,
  public.nerdlyy_connect_reports, public.nerdlyy_connect_moderators,
  public.nerdlyy_connect_moderation_events, public.nerdlyy_connect_restrictions,
  public.nerdlyy_connect_notifications, public.nerdlyy_connect_rate_events,
  public.nerdlyy_connect_profiles
from public, anon, authenticated;

grant select on public.nerdlyy_connect_categories, public.nerdlyy_connect_channels,
  public.nerdlyy_connect_memberships, public.nerdlyy_connect_messages,
  public.nerdlyy_connect_reactions, public.nerdlyy_connect_pins,
  public.nerdlyy_connect_attachments, public.nerdlyy_connect_blocks,
  public.nerdlyy_connect_moderators, public.nerdlyy_connect_notifications
to authenticated;

create policy "Connect categories are visible to signed-in learners"
on public.nerdlyy_connect_categories for select to authenticated using (true);

create policy "Connect public channels and joined private channels are visible"
on public.nerdlyy_connect_channels for select to authenticated
using (
  is_archived = false
  and (visibility = 'public' or private.nerdlyy_connect_is_member(id))
);

create policy "Connect memberships visible to self or channel peers"
on public.nerdlyy_connect_memberships for select to authenticated
using (
  user_id = (select auth.uid())
  or private.nerdlyy_connect_is_member(channel_id)
  or public.is_nerdlyy_admin()
);

create policy "Connect messages visible to channel members"
on public.nerdlyy_connect_messages for select to authenticated
using (
  private.nerdlyy_connect_is_member(channel_id)
  and not private.nerdlyy_connect_users_blocked((select auth.uid()), user_id)
);

create policy "Connect reactions visible to channel members"
on public.nerdlyy_connect_reactions for select to authenticated
using (
  exists (
    select 1 from public.nerdlyy_connect_messages m
    where m.id = message_id and private.nerdlyy_connect_is_member(m.channel_id)
      and not private.nerdlyy_connect_users_blocked((select auth.uid()), m.user_id)
  )
);

create policy "Connect pins visible to channel members"
on public.nerdlyy_connect_pins for select to authenticated
using (private.nerdlyy_connect_is_member(channel_id));

create policy "Connect approved attachments visible to channel members"
on public.nerdlyy_connect_attachments for select to authenticated
using (
  scan_status = 'approved'
  and private.nerdlyy_connect_is_member(channel_id)
);

create policy "Connect users can view their own blocks"
on public.nerdlyy_connect_blocks for select to authenticated
using (blocker_id = (select auth.uid()));

create policy "Connect moderators visible to self or admins"
on public.nerdlyy_connect_moderators for select to authenticated
using (user_id = (select auth.uid()) or public.is_nerdlyy_admin());

create policy "Connect notifications visible to recipient"
on public.nerdlyy_connect_notifications for select to authenticated
using (user_id = (select auth.uid()));

-- No browser role can write community messages, memberships, reactions, pins,
-- reports, restrictions, attachments, moderation events, or notifications.
-- The Edge Function is the only write path and uses service-role credentials.
grant all on public.nerdlyy_connect_categories, public.nerdlyy_connect_channels,
  public.nerdlyy_connect_memberships, public.nerdlyy_connect_messages,
  public.nerdlyy_connect_reactions, public.nerdlyy_connect_pins,
  public.nerdlyy_connect_attachments, public.nerdlyy_connect_blocks,
  public.nerdlyy_connect_reports, public.nerdlyy_connect_moderators,
  public.nerdlyy_connect_moderation_events, public.nerdlyy_connect_restrictions,
  public.nerdlyy_connect_notifications, public.nerdlyy_connect_rate_events,
  public.nerdlyy_connect_profiles
  to service_role;

-- Atomic server-only rate limiter. Never callable with an end-user JWT.
create or replace function public.consume_nerdlyy_connect_rate_limit(p_user_id uuid, p_action text)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_window interval;
  v_limit integer;
  v_count integer;
begin
  if p_user_id is null or p_action not in ('message','edit','membership','reaction','report','block','profile') then
    raise exception 'invalid rate-limit request' using errcode = '22023';
  end if;
  v_window := case p_action
    when 'message' then interval '10 seconds'
    when 'edit' then interval '1 minute'
    when 'membership' then interval '1 minute'
    when 'reaction' then interval '10 seconds'
    when 'block' then interval '1 minute'
    when 'profile' then interval '10 minutes'
    else interval '1 hour'
  end;
  v_limit := case p_action
    when 'message' then 6
    when 'edit' then 8
    when 'membership' then 10
    when 'reaction' then 12
    when 'block' then 20
    when 'profile' then 5
    else 5
  end;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('nerdlyy-connect:' || p_user_id::text || ':' || p_action, 0));
  delete from public.nerdlyy_connect_rate_events where created_at < now() - interval '2 days';
  select count(*)::integer into v_count
  from public.nerdlyy_connect_rate_events
  where user_id = p_user_id and action = p_action and created_at >= now() - v_window;
  if v_count >= v_limit then return false; end if;
  insert into public.nerdlyy_connect_rate_events(user_id, action) values (p_user_id, p_action);
  return true;
end;
$$;
revoke all on function public.consume_nerdlyy_connect_rate_limit(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_nerdlyy_connect_rate_limit(uuid, text) to service_role;

-- Private realtime topics are scoped to joined channel members.
drop policy if exists "Connect members can receive channel realtime" on realtime.messages;
create policy "Connect members can receive channel realtime"
on realtime.messages for select to authenticated
using (
  exists (
    select 1 from public.nerdlyy_connect_memberships m
    where m.user_id = (select auth.uid())
      and realtime.topic() = 'connect:' || m.channel_id::text
  )
  and (
    realtime.messages.extension = 'presence'
    or (
      realtime.messages.extension = 'broadcast'
      and realtime.messages.payload ->> 'event' = 'typing'
      and (realtime.messages.payload - 'event' - 'payload') = '{}'::jsonb
      and jsonb_typeof(realtime.messages.payload -> 'payload') = 'object'
      and jsonb_typeof(realtime.messages.payload -> 'payload' -> 'isTyping') = 'boolean'
      and ((realtime.messages.payload -> 'payload') - 'userId' - 'isTyping') = '{}'::jsonb
    )
  )
);
drop policy if exists "Connect members can publish channel realtime" on realtime.messages;
create policy "Connect members can publish channel realtime"
on realtime.messages for insert to authenticated
with check (
  exists (
    select 1 from public.nerdlyy_connect_memberships m
    where m.user_id = (select auth.uid())
      and realtime.topic() = 'connect:' || m.channel_id::text
  )
  and (
    realtime.messages.extension = 'presence'
    or (
      realtime.messages.extension = 'broadcast'
      and realtime.messages.payload ->> 'event' = 'typing'
      and (realtime.messages.payload - 'event' - 'payload') = '{}'::jsonb
      and jsonb_typeof(realtime.messages.payload -> 'payload') = 'object'
      and realtime.messages.payload -> 'payload' ->> 'userId' = (select auth.uid())::text
      and jsonb_typeof(realtime.messages.payload -> 'payload' -> 'isTyping') = 'boolean'
      and ((realtime.messages.payload -> 'payload') - 'userId' - 'isTyping') = '{}'::jsonb
    )
  )
);

-- Realtime database changes are only emitted for approved persisted messages.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'nerdlyy_connect_messages'
  ) then
    alter publication supabase_realtime add table public.nerdlyy_connect_messages;
  end if;
end $$;

insert into public.nerdlyy_connect_categories(slug, name, description, sort_order)
values
  ('community','Community','Meet learners, share progress and join global discussions.',10),
  ('subjects','Subjects','Discuss school subjects and work through difficult concepts.',20),
  ('building','Build & Collaborate','Share projects, programming and study groups.',30)
on conflict (slug) do nothing;

insert into public.nerdlyy_connect_channels(category_id, slug, name, description, is_announcement, is_read_only)
select c.id, seed.slug, seed.name, seed.description, seed.is_announcement, seed.is_read_only
from (values
  ('community','general','General','A welcoming space for introductions and everyday learning conversations.',false,false),
  ('subjects','physics','Physics','Explore mechanics, electricity, waves and the ideas behind them.',false,false),
  ('subjects','mathematics','Mathematics','Work through problems, proofs, formulas and mathematical reasoning.',false,false),
  ('subjects','computer-science','Computer Science','Discuss computing concepts, systems and computer science fundamentals.',false,false),
  ('subjects','chemistry','Chemistry','Discuss atoms, reactions, equations and laboratory concepts.',false,false),
  ('subjects','biology','Biology','Explore living systems, cells, genetics and life sciences.',false,false),
  ('building','programming','Programming','Ask coding questions and share practical programming knowledge.',false,false),
  ('community','help-questions','Help & Questions','Ask for help and explain what you have tried so far.',false,false),
  ('building','projects-showcase','Projects & Showcase','Share educational projects, demos and constructive feedback.',false,false),
  ('building','study-groups','Study Groups','Find study partners and coordinate focused learning sessions.',false,false),
  ('community','announcements','Announcements','Official Nerdlyy community updates and important notices.',true,true)
) as seed(category_slug,slug,name,description,is_announcement,is_read_only)
join public.nerdlyy_connect_categories c on c.slug = seed.category_slug
on conflict (slug) do nothing;

-- Quarantine bucket: never public; objects are released only after an external
-- malware + content scanning service marks the attachment approved.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'nerdlyy-connect-quarantine',
  'nerdlyy-connect-quarantine',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','application/pdf','text/plain']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Connect users upload to own quarantine folder" on storage.objects;
create policy "Connect users upload to own quarantine folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'nerdlyy-connect-quarantine'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Connect members can download approved attachment objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'nerdlyy-connect-quarantine'
  and exists (
    select 1 from public.nerdlyy_connect_attachments a
    where a.storage_path = storage.objects.name
      and a.scan_status = 'approved'
      and private.nerdlyy_connect_is_member(a.channel_id)
  )
);
-- No SELECT policy exists for quarantined objects; unapproved files cannot be downloaded.

-- Read-only directory summary; only public channels are exposed here.
create or replace view public.nerdlyy_connect_channel_directory
with (security_invoker = false)
as
select c.id, c.category_id, cat.slug as category_slug, c.slug, c.name, c.description, c.visibility,
       c.is_announcement, c.is_read_only, c.created_at,
       (select count(*)::integer from public.nerdlyy_connect_memberships m where m.channel_id = c.id) as member_count
from public.nerdlyy_connect_channels c
left join public.nerdlyy_connect_categories cat on cat.id = c.category_id
where c.visibility = 'public' and c.is_archived = false;
revoke all on public.nerdlyy_connect_channel_directory from public, anon;
grant select on public.nerdlyy_connect_channel_directory to authenticated;
