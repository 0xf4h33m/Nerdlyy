-- Prevent authenticated callers from submitting their own AI question snapshots.
-- AI-generated snapshots are created only by the trusted server after Brain validation.
revoke all on function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer)
  from public, anon, authenticated;
revoke all on function private.create_nerdlyy_ai_test_session(jsonb,jsonb,integer)
  from public, anon, authenticated, service_role;

create or replace function public.create_nerdlyy_ai_test_session_for_user(
  p_user_id uuid,
  p_config jsonb,
  p_snapshot jsonb,
  p_duration_seconds integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := p_user_id;
  v_id uuid;
  v_started timestamptz := clock_timestamp();
  v_expires timestamptz;
  v_question jsonb;
  v_marks numeric;
  v_negative numeric;
  v_max numeric := 0;
  v_quota_id bigint;
  v_seen text[] := '{}'::text[];
  v_qid text;
  v_type text;
  v_answer jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' or v_user is null then
    raise exception 'server authorization required' using errcode = '42501';
  end if;
  if p_config is null or p_snapshot is null
    or jsonb_typeof(p_config) <> 'object'
    or jsonb_typeof(p_snapshot) <> 'array'
    or jsonb_array_length(p_snapshot) not between 5 and 50
    or pg_catalog.octet_length(p_snapshot::text) > 500000
    or p_duration_seconds is null
    or p_duration_seconds not between 60 and 14400 then
    raise exception 'invalid test session payload' using errcode = '22023';
  end if;

  select id into v_quota_id
  from public.nerdlyy_test_ai_request_log
  where user_id = v_user
    and consumed_at is null
    and requested_at > v_started - interval '5 minutes'
  order by requested_at desc
  limit 1
  for update;
  if v_quota_id is null then
    raise exception 'AI generation quota ticket required' using errcode = '42501';
  end if;

  for v_question in select value from jsonb_array_elements(p_snapshot) loop
    v_type := v_question->>'type';
    v_answer := v_question->'correctAnswer';
    v_qid := v_question->>'id';
    v_marks := (v_question->>'marks')::numeric;
    v_negative := coalesce((v_question->>'negativeMarks')::numeric, 0);
    if v_qid is null or v_qid = any(v_seen)
      or coalesce(length(btrim(v_question->>'question')), 0) = 0
      or coalesce(length(btrim(v_question->>'explanation')), 0) = 0
      or coalesce(length(btrim(v_question->>'topic')), 0) = 0
      or v_answer is null
      or coalesce(v_type, '') not in ('mcq','true_false','multiple_select','short_answer','numerical')
      or coalesce(v_question->>'difficulty', '') not in ('easy','medium','hard')
      or v_marks is null or v_marks <= 0 or v_marks > 100
      or v_negative < 0 or v_negative > v_marks
      or jsonb_typeof(coalesce(v_question->'options', '[]'::jsonb)) <> 'array'
      or jsonb_typeof(coalesce(v_question->'acceptedAnswers', '[]'::jsonb)) <> 'array' then
      raise exception 'invalid AI question structure' using errcode = '22023';
    end if;
    if v_type = 'mcq' and (
      jsonb_array_length(v_question->'options') < 2
      or jsonb_typeof(v_answer) <> 'string'
      or not (v_question->'options' ? (v_answer #>> '{}'))
    ) then
      raise exception 'invalid MCQ answer options' using errcode = '22023';
    elsif v_type = 'true_false' and jsonb_typeof(v_answer) <> 'boolean' then
      raise exception 'invalid true false answer' using errcode = '22023';
    elsif v_type = 'multiple_select' and (
      jsonb_array_length(v_question->'options') < 3
      or jsonb_typeof(v_answer) <> 'array'
      or jsonb_array_length(v_answer) = 0
      or not (v_question->'options' @> v_answer)
    ) then
      raise exception 'invalid multiple select answer' using errcode = '22023';
    elsif v_type = 'short_answer' and (
      jsonb_typeof(v_answer) <> 'string'
      or coalesce(jsonb_typeof(v_question->'rubric'), '') <> 'object'
      or v_question->'rubric' = '{}'::jsonb
    ) then
      raise exception 'invalid short answer rubric' using errcode = '22023';
    elsif v_type = 'numerical' and (
      coalesce(jsonb_typeof(v_answer), '') not in ('string','number')
      or (jsonb_typeof(v_answer) = 'string' and (v_answer #>> '{}') !~ '^[+-]?[0-9]+([.][0-9]+)?$')
    ) then
      raise exception 'invalid numerical answer' using errcode = '22023';
    end if;
    v_seen := array_append(v_seen, v_qid);
    v_max := v_max + v_marks;
  end loop;

  update public.nerdlyy_test_ai_request_log
  set consumed_at = v_started
  where id = v_quota_id;
  delete from public.nerdlyy_test_ai_request_log
  where user_id = v_user and requested_at < v_started - interval '2 days';

  v_expires := v_started + pg_catalog.make_interval(secs => p_duration_seconds);
  insert into public.nerdlyy_test_sessions(
    user_id, mode, subject_id, config, question_snapshot,
    duration_seconds, expires_at, max_score, total_count
  )
  values (
    v_user, 'ai', nullif(p_config->>'subjectId', '')::uuid, p_config, p_snapshot,
    p_duration_seconds, v_expires, v_max, jsonb_array_length(p_snapshot)
  )
  returning id into v_id;

  return pg_catalog.jsonb_build_object(
    'id', v_id,
    'started_at', v_started,
    'expires_at', v_expires,
    'duration_seconds', p_duration_seconds
  );
end;
$function$;

revoke all on function public.create_nerdlyy_ai_test_session_for_user(uuid,jsonb,jsonb,integer)
  from public, anon, authenticated;
grant execute on function public.create_nerdlyy_ai_test_session_for_user(uuid,jsonb,jsonb,integer)
  to service_role;
