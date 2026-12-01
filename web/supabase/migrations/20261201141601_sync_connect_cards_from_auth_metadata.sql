-- Keep Connect's intentionally public profile cards aligned with profile data
-- supplied by OAuth, even when a learner has not completed the Nerdlyy profile.
-- Only display name and HTTPS avatar URL are copied; email and other auth data
-- are never exposed through the public profile-card table.

create or replace function private.sync_nerdlyy_connect_card_from_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_community_name text;
  v_profile_name text;
  v_profile_avatar text;
  v_auth_name text;
  v_auth_avatar text;
begin
  select nullif(btrim(cp.display_name), '')
    into v_community_name
    from public.nerdlyy_connect_profiles cp
    where cp.user_id = new.id;

  select nullif(btrim(p.display_name), ''),
         case
           when p.avatar_url like 'https://%' and char_length(p.avatar_url) <= 900 then p.avatar_url
           else null
         end
    into v_profile_name, v_profile_avatar
    from public.nerdlyy_profiles p
    where p.user_id = new.id;

  v_auth_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'preferred_name'), '')
  );
  v_auth_avatar := coalesce(
    case
      when new.raw_user_meta_data ->> 'avatar_url' like 'https://%'
        and char_length(new.raw_user_meta_data ->> 'avatar_url') <= 900
      then new.raw_user_meta_data ->> 'avatar_url'
      else null
    end,
    case
      when new.raw_user_meta_data ->> 'picture' like 'https://%'
        and char_length(new.raw_user_meta_data ->> 'picture') <= 900
      then new.raw_user_meta_data ->> 'picture'
      else null
    end
  );

  insert into public.nerdlyy_connect_profile_cards (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(v_community_name, v_profile_name, v_auth_name, 'Learner'),
    coalesce(v_profile_avatar, v_auth_avatar)
  )
  on conflict (user_id) do update
  set display_name = coalesce(
        v_community_name,
        v_profile_name,
        v_auth_name,
        public.nerdlyy_connect_profile_cards.display_name,
        'Learner'
      ),
      avatar_url = coalesce(
        v_profile_avatar,
        v_auth_avatar,
        public.nerdlyy_connect_profile_cards.avatar_url
      ),
      updated_at = now();

  return new;
end;
$$;

-- Also refresh cards when an OAuth provider updates its public identity fields.
drop trigger if exists nerdlyy_connect_card_auth_user_insert on auth.users;
drop trigger if exists nerdlyy_connect_card_auth_user_sync on auth.users;
create trigger nerdlyy_connect_card_auth_user_insert
after insert on auth.users
for each row execute function private.sync_nerdlyy_connect_card_from_auth_user();
create trigger nerdlyy_connect_card_auth_user_metadata_update
after update of raw_user_meta_data on auth.users
for each row execute function private.sync_nerdlyy_connect_card_from_auth_user();

-- Backfill existing accounts. Prefer explicit Nerdlyy profile/community values,
-- then OAuth name/photo, while retaining existing card values as a last resort.
insert into public.nerdlyy_connect_profile_cards (
  user_id, display_name, avatar_url, community_username, community_bio, community_interests
)
select
  u.id,
  coalesce(
    nullif(btrim(cp.display_name), ''),
    nullif(btrim(p.display_name), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'preferred_name'), ''),
    'Learner'
  ),
  coalesce(
    case when p.avatar_url like 'https://%' and char_length(p.avatar_url) <= 900 then p.avatar_url else null end,
    case when u.raw_user_meta_data ->> 'avatar_url' like 'https://%' and char_length(u.raw_user_meta_data ->> 'avatar_url') <= 900 then u.raw_user_meta_data ->> 'avatar_url' else null end,
    case when u.raw_user_meta_data ->> 'picture' like 'https://%' and char_length(u.raw_user_meta_data ->> 'picture') <= 900 then u.raw_user_meta_data ->> 'picture' else null end
  ),
  cp.username,
  coalesce(cp.bio, ''),
  coalesce(cp.interests, '{}')
from auth.users u
left join public.nerdlyy_profiles p on p.user_id = u.id
left join public.nerdlyy_connect_profiles cp on cp.user_id = u.id
on conflict (user_id) do update
set display_name = coalesce(
      nullif(btrim(excluded.display_name), ''),
      public.nerdlyy_connect_profile_cards.display_name,
      'Learner'
    ),
    avatar_url = coalesce(
      excluded.avatar_url,
      public.nerdlyy_connect_profile_cards.avatar_url
    ),
    community_username = coalesce(excluded.community_username, public.nerdlyy_connect_profile_cards.community_username),
    community_bio = coalesce(excluded.community_bio, public.nerdlyy_connect_profile_cards.community_bio),
    community_interests = coalesce(excluded.community_interests, public.nerdlyy_connect_profile_cards.community_interests),
    updated_at = now();

revoke all on function private.sync_nerdlyy_connect_card_from_auth_user() from public, anon, authenticated;
