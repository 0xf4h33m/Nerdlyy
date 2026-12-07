-- Tests for the 20261207120000_audit_hardening migration: feedback writes are
-- service-role only, retention-delete and admin hot paths have indexes, the
-- legacy arena tables carry per-user rate guards, and achievement sharing
-- stays executable by learners while remaining closed to anon.
begin;
select plan(15);

select has_table('public', 'feedback', 'Feedback table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.feedback'::regclass), 'RLS is enabled on feedback');
select ok(
  not has_table_privilege('anon', 'public.feedback', 'INSERT')
  and not has_table_privilege('authenticated', 'public.feedback', 'INSERT'),
  'Browser roles cannot insert feedback directly; the API route submits with the service role'
);
select ok(has_table_privilege('service_role', 'public.feedback', 'INSERT'), 'The trusted server role can insert feedback');
select ok(has_function_privilege('authenticated', 'public.share_nerdlyy_achievement(text,uuid,uuid)', 'EXECUTE'), 'Learners can share achievements');
select ok(not has_function_privilege('anon', 'public.share_nerdlyy_achievement(text,uuid,uuid)', 'EXECUTE'), 'Anonymous callers cannot share achievements');

select has_index('public', 'nerdlyy_connect_rate_events', 'nerdlyy_connect_rate_events_created_idx', 'Connect rate-event retention deletes have a created_at index');
select has_index('public', 'nerdlyy_feedback_rate_events', 'nerdlyy_feedback_rate_events_created_idx', 'Feedback rate-event retention deletes have a created_at index');
select has_index('public', 'nerdlyy_admin_audit_log', 'nerdlyy_admin_audit_log_target_created_idx', 'Admin dossier audit lookups have a target_user_id index');
select has_index('public', 'nerdlyy_ai_request_log', 'nerdlyy_ai_request_log_requested_idx', 'Admin time-window AI usage counts have a requested_at index');

select has_trigger('public', 'nerdlyy_arena_rooms', 'nerdlyy_arena_room_creation_guard', 'Legacy arena room creation is rate guarded');
select has_trigger('public', 'nerdlyy_arena_submissions', 'nerdlyy_arena_submission_rate_guard', 'Legacy arena submissions are rate guarded');

select ok(
  (select tgtype & 2 <> 0 from pg_trigger where tgrelid = 'public.nerdlyy_arena_rooms'::regclass and tgname = 'nerdlyy_arena_room_creation_guard'),
  'The arena room guard runs before insert'
);
select ok(
  (select tgtype & 2 <> 0 from pg_trigger where tgrelid = 'public.nerdlyy_arena_submissions'::regclass and tgname = 'nerdlyy_arena_submission_rate_guard'),
  'The arena submission guard runs before insert'
);
select ok(
  (select count(*) = 2 from pg_proc where proname in ('nerdlyy_arena_room_creation_guard', 'nerdlyy_arena_submission_rate_guard')
    and proconfig::text like '%search_path%'),
  'Arena guard functions pin an empty search_path'
);

select * from finish();
rollback;
