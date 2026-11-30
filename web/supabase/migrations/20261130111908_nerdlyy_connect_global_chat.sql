-- Nerdlyy Connect: one shared, public conversation for the entire learner community.
-- Membership is provisioned on a learner's first Connect visit through the existing
-- authenticated join action; all message writes still pass through the moderated Edge Function.
do $$ begin
  if not exists (select 1 from public.nerdlyy_connect_categories where slug = 'community') then
    raise exception 'Nerdlyy Connect base migration must be applied before Global Chat.';
  end if;
end $$;
insert into public.nerdlyy_connect_channels (
  category_id, slug, name, description, visibility, is_announcement, is_read_only, is_archived
)
select
  category.id,
  'global-chat',
  'Global Chat',
  'One shared conversation for every Nerdlyy learner. Meet the community, ask questions and share what you are learning.',
  'public', false, false, false
from public.nerdlyy_connect_categories category
where category.slug = 'community'
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  visibility = 'public',
  is_announcement = false,
  is_read_only = false,
  is_archived = false,
  updated_at = now();
