-- Keep SECURITY DEFINER implementations outside the exposed public API schema.
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.consume_nerdlyy_test_ai_quota() set schema private;
alter function public.save_nerdlyy_test_answers(uuid,jsonb) set schema private;
alter function public.submit_nerdlyy_test(uuid,jsonb) set schema private;
alter function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) set schema private;
alter function public.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) set schema private;
alter function public.get_nerdlyy_test_session_view(uuid) set schema private;

revoke all on function private.consume_nerdlyy_test_ai_quota() from public, anon;
revoke all on function private.save_nerdlyy_test_answers(uuid,jsonb) from public, anon;
revoke all on function private.submit_nerdlyy_test(uuid,jsonb) from public, anon;
revoke all on function private.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) from public, anon;
revoke all on function private.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) from public, anon;
revoke all on function private.get_nerdlyy_test_session_view(uuid) from public, anon;

grant execute on function private.consume_nerdlyy_test_ai_quota() to authenticated;
grant execute on function private.save_nerdlyy_test_answers(uuid,jsonb) to authenticated;
grant execute on function private.submit_nerdlyy_test(uuid,jsonb) to authenticated;
grant execute on function private.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) to authenticated;
grant execute on function private.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) to authenticated;
grant execute on function private.get_nerdlyy_test_session_view(uuid) to authenticated;

create or replace function public.consume_nerdlyy_test_ai_quota()
returns jsonb language sql security invoker set search_path = ''
as $function$ select private.consume_nerdlyy_test_ai_quota(); $function$;
create or replace function public.save_nerdlyy_test_answers(p_session_id uuid, p_answers jsonb)
returns boolean language sql security invoker set search_path = ''
as $function$ select private.save_nerdlyy_test_answers(p_session_id,p_answers); $function$;
create or replace function public.submit_nerdlyy_test(p_session_id uuid, p_answers jsonb)
returns jsonb language sql security invoker set search_path = ''
as $function$ select private.submit_nerdlyy_test(p_session_id,p_answers); $function$;
create or replace function public.create_nerdlyy_ai_test_session(p_config jsonb,p_snapshot jsonb,p_duration_seconds integer)
returns jsonb language sql security invoker set search_path = ''
as $function$ select private.create_nerdlyy_ai_test_session(p_config,p_snapshot,p_duration_seconds); $function$;
create or replace function public.start_nerdlyy_verified_test(
  p_subject_id uuid,p_chapter_id uuid,p_topic_id uuid,p_difficulty text,
  p_count integer,p_duration_seconds integer,p_config jsonb
) returns jsonb language sql security invoker set search_path = ''
as $function$ select private.start_nerdlyy_verified_test(p_subject_id,p_chapter_id,p_topic_id,p_difficulty,p_count,p_duration_seconds,p_config); $function$;
create or replace function public.get_nerdlyy_test_session_view(p_session_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $function$ select private.get_nerdlyy_test_session_view(p_session_id); $function$;

revoke all on function public.consume_nerdlyy_test_ai_quota() from public, anon;
revoke all on function public.save_nerdlyy_test_answers(uuid,jsonb) from public, anon;
revoke all on function public.submit_nerdlyy_test(uuid,jsonb) from public, anon;
revoke all on function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) from public, anon;
revoke all on function public.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) from public, anon;
revoke all on function public.get_nerdlyy_test_session_view(uuid) from public, anon;
grant execute on function public.consume_nerdlyy_test_ai_quota() to authenticated;
grant execute on function public.save_nerdlyy_test_answers(uuid,jsonb) to authenticated;
grant execute on function public.submit_nerdlyy_test(uuid,jsonb) to authenticated;
grant execute on function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) to authenticated;
grant execute on function public.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) to authenticated;
grant execute on function public.get_nerdlyy_test_session_view(uuid) to authenticated;

-- Consolidate overlapping SELECT policies while keeping admin writes explicit.
drop policy "Active test catalog visible to learners" on public.nerdlyy_test_subjects;
drop policy "Admins manage test subjects" on public.nerdlyy_test_subjects;
create policy "Learners and admins read test subjects" on public.nerdlyy_test_subjects
for select to authenticated using (is_active or (select public.is_nerdlyy_admin()));
create policy "Admins insert test subjects" on public.nerdlyy_test_subjects
for insert to authenticated with check ((select public.is_nerdlyy_admin()));
create policy "Admins update test subjects" on public.nerdlyy_test_subjects
for update to authenticated using ((select public.is_nerdlyy_admin())) with check ((select public.is_nerdlyy_admin()));
create policy "Admins delete test subjects" on public.nerdlyy_test_subjects
for delete to authenticated using ((select public.is_nerdlyy_admin()));

drop policy "Active chapters visible to learners" on public.nerdlyy_test_chapters;
drop policy "Admins manage test chapters" on public.nerdlyy_test_chapters;
create policy "Learners and admins read test chapters" on public.nerdlyy_test_chapters
for select to authenticated using (
  (is_active and exists (
    select 1 from public.nerdlyy_test_subjects s where s.id = subject_id and s.is_active
  )) or (select public.is_nerdlyy_admin())
);
create policy "Admins insert test chapters" on public.nerdlyy_test_chapters
for insert to authenticated with check ((select public.is_nerdlyy_admin()));
create policy "Admins update test chapters" on public.nerdlyy_test_chapters
for update to authenticated using ((select public.is_nerdlyy_admin())) with check ((select public.is_nerdlyy_admin()));
create policy "Admins delete test chapters" on public.nerdlyy_test_chapters
for delete to authenticated using ((select public.is_nerdlyy_admin()));

drop policy "Active topics visible to learners" on public.nerdlyy_test_topics;
drop policy "Admins manage test topics" on public.nerdlyy_test_topics;
create policy "Learners and admins read test topics" on public.nerdlyy_test_topics
for select to authenticated using (
  (is_active and exists (
    select 1 from public.nerdlyy_test_chapters c
    join public.nerdlyy_test_subjects s on s.id = c.subject_id
    where c.id = chapter_id and c.is_active and s.is_active
  )) or (select public.is_nerdlyy_admin())
);
create policy "Admins insert test topics" on public.nerdlyy_test_topics
for insert to authenticated with check ((select public.is_nerdlyy_admin()));
create policy "Admins update test topics" on public.nerdlyy_test_topics
for update to authenticated using ((select public.is_nerdlyy_admin())) with check ((select public.is_nerdlyy_admin()));
create policy "Admins delete test topics" on public.nerdlyy_test_topics
for delete to authenticated using ((select public.is_nerdlyy_admin()));

drop policy "Admins manage test question bank" on public.nerdlyy_test_questions;
create policy "Admins read test question bank" on public.nerdlyy_test_questions
for select to authenticated using ((select public.is_nerdlyy_admin()));
create policy "Admins insert test question bank" on public.nerdlyy_test_questions
for insert to authenticated with check ((select public.is_nerdlyy_admin()));
create policy "Admins update test question bank" on public.nerdlyy_test_questions
for update to authenticated using ((select public.is_nerdlyy_admin())) with check ((select public.is_nerdlyy_admin()));
create policy "Admins delete test question bank" on public.nerdlyy_test_questions
for delete to authenticated using ((select public.is_nerdlyy_admin()));

drop policy "Learners read own test history" on public.nerdlyy_test_sessions;
drop policy "Admins read test sessions" on public.nerdlyy_test_sessions;
create policy "Learners and admins read test history" on public.nerdlyy_test_sessions
for select to authenticated using (
  (select auth.uid()) = user_id or (select public.is_nerdlyy_admin())
);
