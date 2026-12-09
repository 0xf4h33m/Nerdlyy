-- Member-created Connect channels with explicit owner/moderator permissions.
-- Writes remain restricted to the service-role Edge Function.

alter table public.nerdlyy_connect_memberships
  drop constraint if exists nerdlyy_connect_memberships_role_check;

alter table public.nerdlyy_connect_memberships
  add constraint nerdlyy_connect_memberships_role_check
  check (role in ('member', 'moderator', 'owner'));

create index if not exists nerdlyy_connect_memberships_channel_role
  on public.nerdlyy_connect_memberships (channel_id, role);

-- Keep the shared moderator predicate aligned with the owner role.
create or replace function private.nerdlyy_connect_is_moderator(p_channel_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_nerdlyy_admin()
    or exists (
      select 1 from public.nerdlyy_connect_moderators m
      where m.channel_id = p_channel_id and m.user_id = p_user_id
    )
    or exists (
      select 1 from public.nerdlyy_connect_memberships m
      where m.channel_id = p_channel_id and m.user_id = p_user_id
        and m.role in ('moderator', 'owner')
    );
$$;
revoke all on function private.nerdlyy_connect_is_moderator(uuid, uuid) from public, anon;
grant execute on function private.nerdlyy_connect_is_moderator(uuid, uuid) to authenticated, service_role;

-- Existing channels retain their creator as owner where that creator is known.
insert into public.nerdlyy_connect_memberships (channel_id, user_id, role)
select c.id, c.created_by, 'owner'
from public.nerdlyy_connect_channels c
where c.created_by is not null
on conflict (channel_id, user_id) do update set role = 'owner';

delete from public.nerdlyy_connect_moderators m
using public.nerdlyy_connect_channels c
where c.id = m.channel_id and c.created_by = m.user_id;

-- Membership changes share the channel-row lock with archive operations.
-- This prevents late joins to an archived channel and stale moderator grants.
create or replace function public.join_nerdlyy_connect_channel(
  p_channel_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_visibility text;
  v_is_archived boolean;
begin
  if p_channel_id is null or p_user_id is null then
    raise exception 'invalid channel membership request' using errcode = '22023';
  end if;

  select c.visibility, c.is_archived into v_visibility, v_is_archived
  from public.nerdlyy_connect_channels c
  where c.id = p_channel_id
  for update;

  if not found or v_visibility <> 'public' or v_is_archived then
    raise exception 'channel unavailable' using errcode = 'P0002';
  end if;

  insert into public.nerdlyy_connect_memberships (channel_id, user_id, role)
  values (p_channel_id, p_user_id, 'member')
  on conflict (channel_id, user_id) do nothing;
end;
$$;
revoke all on function public.join_nerdlyy_connect_channel(uuid, uuid) from public, anon, authenticated;
grant execute on function public.join_nerdlyy_connect_channel(uuid, uuid) to service_role;

create or replace function public.leave_nerdlyy_connect_channel(
  p_channel_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_visibility text;
  v_is_archived boolean;
  v_role text;
begin
  if p_channel_id is null or p_user_id is null then
    raise exception 'invalid channel membership request' using errcode = '22023';
  end if;

  select c.slug, c.visibility, c.is_archived into v_slug, v_visibility, v_is_archived
  from public.nerdlyy_connect_channels c
  where c.id = p_channel_id
  for update;

  if not found or v_visibility <> 'public' or v_is_archived then
    raise exception 'channel unavailable' using errcode = 'P0002';
  end if;
  if v_slug = 'global-chat' then
    raise exception 'global chat cannot be left' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.nerdlyy_connect_memberships m
  where m.channel_id = p_channel_id and m.user_id = p_user_id
  for update;

  if not found then
    return;
  end if;
  if v_role = 'owner' then
    raise exception 'channel owner cannot leave without archiving or transferring ownership' using errcode = '42501';
  end if;

  delete from public.nerdlyy_connect_moderators
  where channel_id = p_channel_id and user_id = p_user_id;
  delete from public.nerdlyy_connect_memberships
  where channel_id = p_channel_id and user_id = p_user_id;
end;
$$;
revoke all on function public.leave_nerdlyy_connect_channel(uuid, uuid) from public, anon, authenticated;
grant execute on function public.leave_nerdlyy_connect_channel(uuid, uuid) to service_role;

-- Channel and moderator creation are atomic: no orphaned channels or half-applied
-- moderator assignments if a second database write fails.
create or replace function public.create_nerdlyy_connect_channel(
  p_actor_id uuid,
  p_category_id uuid,
  p_slug text,
  p_name text,
  p_description text,
  p_is_announcement boolean default false,
  p_is_read_only boolean default false
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_channel_id uuid;
  v_owned_count integer;
begin
  if p_actor_id is null or p_category_id is null or p_slug is null or p_name is null
    or p_slug !~ '^[a-z0-9-]{2,60}$'
    or char_length(btrim(p_name)) not between 2 and 60
    or char_length(coalesce(p_description, '')) > 300 then
    raise exception 'invalid channel details' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-connect-channel-owner:' || p_actor_id::text, 0)
  );
  select count(*)::integer into v_owned_count
  from public.nerdlyy_connect_channels
  where created_by = p_actor_id and is_archived = false;
  if v_owned_count >= 5 then
    raise exception 'channel ownership limit reached' using errcode = '23514';
  end if;

  insert into public.nerdlyy_connect_channels (
    category_id, slug, name, description, visibility,
    is_announcement, is_read_only, created_by
  ) values (
    p_category_id, p_slug, btrim(p_name), coalesce(btrim(p_description), ''),
    'public', coalesce(p_is_announcement, false),
    coalesce(p_is_read_only, false), p_actor_id
  ) returning id into v_channel_id;

  insert into public.nerdlyy_connect_memberships (channel_id, user_id, role)
  values (v_channel_id, p_actor_id, 'owner');

  return v_channel_id;
end;
$$;
revoke all on function public.create_nerdlyy_connect_channel(uuid, uuid, text, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.create_nerdlyy_connect_channel(uuid, uuid, text, text, text, boolean, boolean) to service_role;

create or replace function public.set_nerdlyy_connect_channel_moderator(
  p_channel_id uuid,
  p_actor_id uuid,
  p_target_user_id uuid,
  p_enabled boolean,
  p_actor_is_admin boolean default false
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor_role text;
  v_target_role text;
  v_channel_owner uuid;
begin
  if p_channel_id is null or p_actor_id is null or p_target_user_id is null
    or p_enabled is null or p_actor_id = p_target_user_id then
    raise exception 'invalid moderator assignment' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('nerdlyy-connect-moderator:' || p_channel_id::text || ':' || p_target_user_id::text, 0)
  );

  select c.created_by into v_channel_owner
  from public.nerdlyy_connect_channels c
  where c.id = p_channel_id and c.is_archived = false
  for update;
  if not found then
    raise exception 'channel unavailable' using errcode = 'P0002';
  end if;

  select role into v_actor_role
  from public.nerdlyy_connect_memberships
  where channel_id = p_channel_id and user_id = p_actor_id
  for update;

  if not coalesce(p_actor_is_admin, false)
    and (v_channel_owner <> p_actor_id or coalesce(v_actor_role, '') <> 'owner') then
    raise exception 'only the channel owner can manage moderators' using errcode = '42501';
  end if;

  select role into v_target_role
  from public.nerdlyy_connect_memberships
  where channel_id = p_channel_id and user_id = p_target_user_id
  for update;

  if not found then
    if not coalesce(p_actor_is_admin, false) or not p_enabled then
      raise exception 'target must already be a channel member' using errcode = 'P0002';
    end if;
    insert into public.nerdlyy_connect_memberships (channel_id, user_id, role)
    values (p_channel_id, p_target_user_id, 'member');
    v_target_role := 'member';
  end if;

  if v_target_role = 'owner' then
    raise exception 'channel ownership cannot be replaced with a moderator role' using errcode = '42501';
  end if;

  if p_enabled then
    insert into public.nerdlyy_connect_moderators (channel_id, user_id, assigned_by)
    values (p_channel_id, p_target_user_id, p_actor_id)
    on conflict (channel_id, user_id) do update set assigned_by = excluded.assigned_by;
    update public.nerdlyy_connect_memberships
    set role = 'moderator'
    where channel_id = p_channel_id and user_id = p_target_user_id;
  else
    delete from public.nerdlyy_connect_moderators
    where channel_id = p_channel_id and user_id = p_target_user_id;
    update public.nerdlyy_connect_memberships
    set role = 'member'
    where channel_id = p_channel_id and user_id = p_target_user_id and role = 'moderator';
  end if;
end;
$$;
revoke all on function public.set_nerdlyy_connect_channel_moderator(uuid, uuid, uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.set_nerdlyy_connect_channel_moderator(uuid, uuid, uuid, boolean, boolean) to service_role;


create or replace function public.archive_nerdlyy_connect_channel(
  p_channel_id uuid,
  p_actor_id uuid,
  p_actor_is_admin boolean default false
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_created_by uuid;
  v_is_archived boolean;
  v_actor_role text;
begin
  if p_channel_id is null or p_actor_id is null then
    raise exception 'invalid channel archive request' using errcode = '22023';
  end if;

  select c.slug, c.created_by, c.is_archived
    into v_slug, v_created_by, v_is_archived
  from public.nerdlyy_connect_channels c
  where c.id = p_channel_id
  for update;

  if not found or v_is_archived then
    raise exception 'channel unavailable or already archived' using errcode = 'P0002';
  end if;
  if v_slug = 'global-chat' then
    raise exception 'global chat cannot be archived' using errcode = '42501';
  end if;

  select m.role into v_actor_role
  from public.nerdlyy_connect_memberships m
  where m.channel_id = p_channel_id and m.user_id = p_actor_id;

  if not coalesce(p_actor_is_admin, false)
    and (v_created_by <> p_actor_id or coalesce(v_actor_role, '') <> 'owner') then
    raise exception 'only the channel owner can archive this channel' using errcode = '42501';
  end if;

  update public.nerdlyy_connect_channels
  set is_archived = true, updated_at = now()
  where id = p_channel_id;

  delete from public.nerdlyy_connect_presence where channel_id = p_channel_id;
  delete from public.nerdlyy_connect_moderators where channel_id = p_channel_id;
  delete from public.nerdlyy_connect_memberships where channel_id = p_channel_id;
  return v_slug;
end;
$$;
revoke all on function public.archive_nerdlyy_connect_channel(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.archive_nerdlyy_connect_channel(uuid, uuid, boolean) to service_role;

create or replace function public.consume_nerdlyy_connect_rate_limit(p_user_id uuid, p_action text)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_window interval;
  v_limit integer;
  v_count integer;
begin
  if p_user_id is null or p_action not in ('message','edit','membership','reaction','report','block','profile','channel-create','moderator') then
    raise exception 'invalid rate-limit request' using errcode = '22023';
  end if;
  v_window := case p_action
    when 'message' then interval '10 seconds'
    when 'edit' then interval '1 minute'
    when 'membership' then interval '1 minute'
    when 'reaction' then interval '10 seconds'
    when 'block' then interval '1 minute'
    when 'profile' then interval '10 minutes'
    when 'channel-create' then interval '1 hour'
    when 'moderator' then interval '1 hour'
    else interval '1 hour'
  end;
  v_limit := case p_action
    when 'message' then 6
    when 'edit' then 8
    when 'membership' then 10
    when 'reaction' then 12
    when 'block' then 20
    when 'profile' then 5
    when 'channel-create' then 3
    when 'moderator' then 20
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
