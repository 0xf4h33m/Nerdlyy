-- Replace one unread-count query per membership with a single RLS-aware aggregate.
create or replace function public.get_nerdlyy_connect_unread_counts()
returns table(channel_id uuid, unread_count bigint)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    membership.channel_id,
    count(message.id)::bigint as unread_count
  from public.nerdlyy_connect_memberships as membership
  left join public.nerdlyy_connect_messages as message
    on message.channel_id = membership.channel_id
    and message.created_at > coalesce(membership.last_read_at, '-infinity'::timestamptz)
    and message.user_id <> (select auth.uid())
  where (select auth.uid()) is not null
    and membership.user_id = (select auth.uid())
  group by membership.channel_id;
$function$;

revoke all on function public.get_nerdlyy_connect_unread_counts() from public, anon;
grant execute on function public.get_nerdlyy_connect_unread_counts() to authenticated;
