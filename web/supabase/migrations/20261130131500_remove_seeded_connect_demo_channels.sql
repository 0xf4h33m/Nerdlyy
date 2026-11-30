-- Keep Nerdlyy Connect focused on its single shared Global Chat by default.
-- Remove only the original empty seed channels; preserve anything with real
-- messages or memberships and preserve any channels created by administrators.
delete from public.nerdlyy_connect_channels channel
where channel.slug in (
  'general',
  'physics',
  'mathematics',
  'computer-science',
  'programming',
  'help-questions',
  'projects-showcase',
  'study-groups',
  'announcements'
)
and not exists (
  select 1 from public.nerdlyy_connect_messages message
  where message.channel_id = channel.id
)
and not exists (
  select 1 from public.nerdlyy_connect_memberships membership
  where membership.channel_id = channel.id
);

-- These were only taxonomy buckets for the removed demo channels. Keep the
-- community category because Global Chat belongs to it.
delete from public.nerdlyy_connect_categories category
where category.slug in ('subjects', 'building')
and not exists (
  select 1 from public.nerdlyy_connect_channels channel
  where channel.category_id = category.id
);
