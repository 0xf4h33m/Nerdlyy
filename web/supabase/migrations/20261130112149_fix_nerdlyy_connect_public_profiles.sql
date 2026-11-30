-- Keep public Connect profile cards in a dedicated, RLS-protected table.
-- Do not expose auth.users through a SECURITY DEFINER view.
drop view if exists public.nerdlyy_connect_profile_cards;

create table public.nerdlyy_connect_profile_cards (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner' check (char_length(display_name) between 1 and 80),
  avatar_url text check (
    avatar_url is null or (avatar_url like 'https://%' and char_length(avatar_url) <= 900)
  ),
  community_username text check (
    community_username is null or community_username ~ '^[a-zA-Z0-9_]{3,24}$'
  ),
  community_bio text not null default '' check (char_length(community_bio) <= 240),
  community_interests text[] not null default '{}' check (cardinality(community_interests) <= 12),
  updated_at timestamptz not null default now()
);

alter table public.nerdlyy_connect_profile_cards enable row level security;
revoke all on public.nerdlyy_connect_profile_cards from public, anon, authenticated;
grant select on public.nerdlyy_connect_profile_cards to authenticated;
grant all on public.nerdlyy_connect_profile_cards to service_role;

create policy "Connect public profile cards are visible to signed-in learners"
on public.nerdlyy_connect_profile_cards
for select to authenticated
using (true);

-- Synchronize only explicitly public profile fields. These trigger functions
-- live in the private schema and never expose auth.users through PostgREST.
create or replace function private.sync_nerdlyy_connect_card_from_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.nerdlyy_connect_profile_cards (user_id, display_name)
  values (new.id, 'Learner')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create or replace function private.sync_nerdlyy_connect_card_from_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.nerdlyy_connect_profile_cards (user_id, display_name, avatar_url)
  values (
    new.user_id,
    coalesce(nullif(btrim(new.display_name), ''), 'Learner'),
    case
      when new.avatar_url like 'https://%' and char_length(new.avatar_url) <= 900 then new.avatar_url
      else null
    end
  )
  on conflict (user_id) do update
  set display_name = case
        when exists (
          select 1 from public.nerdlyy_connect_profiles cp
          where cp.user_id = new.user_id
        ) then public.nerdlyy_connect_profile_cards.display_name
        else excluded.display_name
      end,
      avatar_url = excluded.avatar_url,
      updated_at = now();
  return new;
end;
$$;

create or replace function private.sync_nerdlyy_connect_card_from_community_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_display_name text;
  v_username text;
  v_bio text;
  v_interests text[];
begin
  if tg_op = 'DELETE' then
    v_user_id := old.user_id;
    select coalesce(nullif(btrim(p.display_name), ''), 'Learner')
      into v_display_name
      from public.nerdlyy_profiles p
      where p.user_id = v_user_id;
    update public.nerdlyy_connect_profile_cards
      set display_name = coalesce(v_display_name, 'Learner'),
          community_username = null,
          community_bio = '',
          community_interests = '{}',
          updated_at = now()
      where user_id = v_user_id;
    return old;
  end if;

  v_user_id := new.user_id;
  v_display_name := coalesce(nullif(btrim(new.display_name), ''), 'Learner');
  v_username := new.username;
  v_bio := coalesce(new.bio, '');
  v_interests := coalesce(new.interests, '{}');

  insert into public.nerdlyy_connect_profile_cards (
    user_id, display_name, community_username, community_bio, community_interests
  )
  values (v_user_id, v_display_name, v_username, v_bio, v_interests)
  on conflict (user_id) do update
  set display_name = excluded.display_name,
      community_username = excluded.community_username,
      community_bio = excluded.community_bio,
      community_interests = excluded.community_interests,
      updated_at = now();
  return new;
end;
$$;

drop trigger if exists nerdlyy_connect_card_auth_user_insert on auth.users;
create trigger nerdlyy_connect_card_auth_user_insert
after insert on auth.users
for each row execute function private.sync_nerdlyy_connect_card_from_auth_user();

drop trigger if exists nerdlyy_connect_card_profile_sync on public.nerdlyy_profiles;
create trigger nerdlyy_connect_card_profile_sync
after insert or update of display_name, avatar_url on public.nerdlyy_profiles
for each row execute function private.sync_nerdlyy_connect_card_from_profile();

drop trigger if exists nerdlyy_connect_card_community_profile_sync on public.nerdlyy_connect_profiles;
create trigger nerdlyy_connect_card_community_profile_sync
after insert or update or delete on public.nerdlyy_connect_profiles
for each row execute function private.sync_nerdlyy_connect_card_from_community_profile();

-- Backfill cards for current accounts using only public profile fields.
insert into public.nerdlyy_connect_profile_cards (
  user_id, display_name, avatar_url, community_username, community_bio, community_interests
)
select
  u.id,
  coalesce(nullif(btrim(cp.display_name), ''), nullif(btrim(p.display_name), ''), 'Learner'),
  case
    when p.avatar_url like 'https://%' and char_length(p.avatar_url) <= 900 then p.avatar_url
    else null
  end,
  cp.username,
  coalesce(cp.bio, ''),
  coalesce(cp.interests, '{}')
from auth.users u
left join public.nerdlyy_profiles p on p.user_id = u.id
left join public.nerdlyy_connect_profiles cp on cp.user_id = u.id
on conflict (user_id) do update
set display_name = excluded.display_name,
    avatar_url = excluded.avatar_url,
    community_username = excluded.community_username,
    community_bio = excluded.community_bio,
    community_interests = excluded.community_interests,
    updated_at = now();

-- Return only an aggregate count for a public channel. This narrowly scoped
-- private helper preserves accurate directory counts without exposing membership
-- rows or relying on a SECURITY DEFINER view.
create or replace function private.nerdlyy_connect_public_member_count(p_channel_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.nerdlyy_connect_memberships m
  where m.channel_id = p_channel_id
    and exists (
      select 1 from public.nerdlyy_connect_channels c
      where c.id = p_channel_id and c.visibility = 'public' and c.is_archived = false
    );
$$;
revoke all on function private.nerdlyy_connect_public_member_count(uuid) from public, anon;
grant execute on function private.nerdlyy_connect_public_member_count(uuid) to authenticated, service_role;

-- The channel directory contains only public channels and is safe to evaluate
-- with the caller's RLS permissions instead of the view owner's permissions.
create or replace view public.nerdlyy_connect_channel_directory
with (security_invoker = true)
as
select c.id, c.category_id, cat.slug as category_slug, c.slug, c.name, c.description, c.visibility,
       c.is_announcement, c.is_read_only, c.created_at,
       private.nerdlyy_connect_public_member_count(c.id) as member_count
from public.nerdlyy_connect_channels c
left join public.nerdlyy_connect_categories cat on cat.id = c.category_id
where c.visibility = 'public' and c.is_archived = false;

revoke all on public.nerdlyy_connect_channel_directory from public, anon;
grant select on public.nerdlyy_connect_channel_directory to authenticated;

-- Keep trigger functions inaccessible through the public Data API.
revoke all on function private.sync_nerdlyy_connect_card_from_auth_user() from public, anon, authenticated;
revoke all on function private.sync_nerdlyy_connect_card_from_profile() from public, anon, authenticated;
revoke all on function private.sync_nerdlyy_connect_card_from_community_profile() from public, anon, authenticated;
