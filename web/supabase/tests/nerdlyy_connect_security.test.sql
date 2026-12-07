begin;
select plan(14);

select has_table('public', 'nerdlyy_connect_channels', 'Connect channel table exists');
select has_table('public', 'nerdlyy_connect_messages', 'Connect message table exists');
select has_table('public', 'nerdlyy_connect_moderation_events', 'Moderation audit table exists');
select has_table('public', 'nerdlyy_connect_profiles', 'Moderated community profile table exists');
select has_table('public', 'nerdlyy_connect_profile_cards', 'Public Connect profile cards use a dedicated table');
select ok((select relrowsecurity from pg_class where oid = 'public.nerdlyy_connect_messages'::regclass), 'RLS is enabled on messages');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'INSERT'), 'Authenticated clients cannot insert messages directly');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'UPDATE'), 'Authenticated clients cannot edit messages directly');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'DELETE'), 'Authenticated clients cannot delete messages directly');
select ok(not has_function_privilege('authenticated', 'public.consume_nerdlyy_connect_rate_limit(uuid,text)', 'EXECUTE'), 'Clients cannot invoke the server-only rate limiter');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_profile_cards', 'INSERT'), 'Learners cannot write public profile cards directly');
select ok((select reloptions @> array['security_invoker=true'] from pg_class where oid = 'public.nerdlyy_connect_channel_directory'::regclass), 'Channel directory respects caller RLS');
select ok((select count(*) >= 1 from public.nerdlyy_connect_channels where is_archived = false), 'At least one default community channel remains after the demo-seed cleanup');
select ok(exists (select 1 from public.nerdlyy_connect_channels where slug = 'global-chat' and visibility = 'public' and is_archived = false and is_read_only = false), 'Global Chat is public and writable by joined learners');

select * from finish();
rollback;
