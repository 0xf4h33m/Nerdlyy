begin;
select plan(10);

select has_table('public', 'nerdlyy_connect_channels', 'Connect channel table exists');
select has_table('public', 'nerdlyy_connect_messages', 'Connect message table exists');
select has_table('public', 'nerdlyy_connect_moderation_events', 'Moderation audit table exists');
select has_table('public', 'nerdlyy_connect_profiles', 'Moderated community profile table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.nerdlyy_connect_messages'::regclass), 'RLS is enabled on messages');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'INSERT'), 'Authenticated clients cannot insert messages directly');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'UPDATE'), 'Authenticated clients cannot edit messages directly');
select ok(not has_table_privilege('authenticated', 'public.nerdlyy_connect_messages', 'DELETE'), 'Authenticated clients cannot delete messages directly');
select ok(not has_function_privilege('authenticated', 'public.consume_nerdlyy_connect_rate_limit(uuid,text)', 'EXECUTE'), 'Clients cannot invoke the server-only rate limiter');
select ok((select count(*) >= 11 from public.nerdlyy_connect_channels where is_archived = false), 'Default community channels are seeded');

select * from finish();
rollback;
