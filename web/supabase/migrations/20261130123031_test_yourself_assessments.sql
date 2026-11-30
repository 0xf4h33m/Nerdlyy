create table if not exists public.nerdlyy_test_subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nerdlyy_test_subject_name_len check (char_length(name) between 1 and 100),
  constraint nerdlyy_test_subject_slug check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.nerdlyy_test_chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.nerdlyy_test_subjects(id) on delete cascade,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(subject_id, name),
  constraint nerdlyy_test_chapter_name_len check (char_length(name) between 1 and 140)
);

create table if not exists public.nerdlyy_test_topics (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.nerdlyy_test_chapters(id) on delete cascade,
  parent_id uuid references public.nerdlyy_test_topics(id) on delete cascade,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(chapter_id, parent_id, name),
  constraint nerdlyy_test_topic_name_len check (char_length(name) between 1 and 140)
);

create index if not exists nerdlyy_test_chapters_subject_idx on public.nerdlyy_test_chapters(subject_id, sort_order);
create index if not exists nerdlyy_test_topics_chapter_idx on public.nerdlyy_test_topics(chapter_id, sort_order);

create table if not exists public.nerdlyy_test_questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.nerdlyy_test_subjects(id) on delete restrict,
  chapter_id uuid references public.nerdlyy_test_chapters(id) on delete set null,
  topic_id uuid references public.nerdlyy_test_topics(id) on delete set null,
  question_type text not null check (question_type in ('mcq','true_false','multiple_select','short_answer','numerical')),
  prompt text not null check (char_length(prompt) between 1 and 4000),
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  correct_answer jsonb not null,
  accepted_answers jsonb not null default '[]'::jsonb check (jsonb_typeof(accepted_answers) = 'array'),
  explanation text not null default '',
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  marks numeric(7,2) not null default 1 check (marks > 0 and marks <= 100),
  negative_marks numeric(7,2) not null default 0 check (negative_marks >= 0 and negative_marks <= marks),
  rubric jsonb not null default '{}'::jsonb check (jsonb_typeof(rubric) = 'object'),
  status text not null default 'pending' check (status in ('pending','approved','rejected','archived')),
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nerdlyy_test_question_answer_consistency check (
    (question_type='mcq' and jsonb_typeof(correct_answer)='string' and jsonb_array_length(options)>=2 and options ? (correct_answer #>> '{}'))
    or (question_type='true_false' and jsonb_typeof(correct_answer)='boolean')
    or (question_type='multiple_select' and jsonb_typeof(correct_answer)='array' and jsonb_array_length(options)>=3 and jsonb_array_length(correct_answer)>0 and options @> correct_answer)
    or (question_type='short_answer' and jsonb_typeof(correct_answer)='string' and jsonb_typeof(rubric)='object' and rubric <> '{}'::jsonb)
    or (question_type='numerical' and jsonb_typeof(correct_answer) in ('string','number'))
  )
);

create index if not exists nerdlyy_test_questions_bank_idx
  on public.nerdlyy_test_questions(subject_id, chapter_id, topic_id, difficulty)
  where status = 'approved';

create table if not exists public.nerdlyy_test_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('ai','verified','quick')),
  subject_id uuid references public.nerdlyy_test_subjects(id) on delete set null,
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  question_snapshot jsonb not null check (jsonb_typeof(question_snapshot) = 'array' and jsonb_array_length(question_snapshot) between 1 and 100),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  duration_seconds integer not null check (duration_seconds between 60 and 14400),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score numeric(9,2),
  max_score numeric(9,2) not null check (max_score > 0),
  correct_count integer,
  total_count integer not null,
  time_taken_seconds integer,
  result jsonb,
  created_at timestamptz not null default now(),
  constraint nerdlyy_test_session_deadline check (expires_at > started_at)
);

create index if not exists nerdlyy_test_sessions_user_time on public.nerdlyy_test_sessions(user_id, created_at desc);
create index if not exists nerdlyy_test_sessions_active on public.nerdlyy_test_sessions(user_id, expires_at) where status = 'in_progress';

create table if not exists public.nerdlyy_test_ai_request_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  consumed_at timestamptz
);
create index if not exists nerdlyy_test_ai_request_log_user_time
  on public.nerdlyy_test_ai_request_log(user_id, requested_at desc);

alter table public.nerdlyy_test_subjects enable row level security;
alter table public.nerdlyy_test_chapters enable row level security;
alter table public.nerdlyy_test_topics enable row level security;
alter table public.nerdlyy_test_questions enable row level security;
alter table public.nerdlyy_test_sessions enable row level security;
alter table public.nerdlyy_test_ai_request_log enable row level security;

revoke all on public.nerdlyy_test_subjects, public.nerdlyy_test_chapters, public.nerdlyy_test_topics,
  public.nerdlyy_test_questions, public.nerdlyy_test_sessions, public.nerdlyy_test_ai_request_log
  from public, anon, authenticated;
grant select, insert, update, delete on public.nerdlyy_test_subjects, public.nerdlyy_test_chapters, public.nerdlyy_test_topics, public.nerdlyy_test_questions to authenticated;
grant select (id,user_id,mode,subject_id,config,answers,status,duration_seconds,started_at,expires_at,submitted_at,score,max_score,correct_count,total_count,time_taken_seconds,result,created_at) on public.nerdlyy_test_sessions to authenticated;

create policy "Active test catalog visible to learners" on public.nerdlyy_test_subjects
for select to authenticated using (is_active);
create policy "Active chapters visible to learners" on public.nerdlyy_test_chapters
for select to authenticated using (is_active and exists (
  select 1 from public.nerdlyy_test_subjects s where s.id = subject_id and s.is_active
));
create policy "Active topics visible to learners" on public.nerdlyy_test_topics
for select to authenticated using (is_active and exists (
  select 1 from public.nerdlyy_test_chapters c join public.nerdlyy_test_subjects s on s.id = c.subject_id
  where c.id = chapter_id and c.is_active and s.is_active
));
create policy "Admins manage test subjects" on public.nerdlyy_test_subjects
for all to authenticated using (public.is_nerdlyy_admin()) with check (public.is_nerdlyy_admin());
create policy "Admins manage test chapters" on public.nerdlyy_test_chapters
for all to authenticated using (public.is_nerdlyy_admin()) with check (public.is_nerdlyy_admin());
create policy "Admins manage test topics" on public.nerdlyy_test_topics
for all to authenticated using (public.is_nerdlyy_admin()) with check (public.is_nerdlyy_admin());
create policy "Admins manage test question bank" on public.nerdlyy_test_questions
for all to authenticated using (public.is_nerdlyy_admin()) with check (public.is_nerdlyy_admin());
create policy "Learners read own test history" on public.nerdlyy_test_sessions
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Admins read test sessions" on public.nerdlyy_test_sessions
for select to authenticated using (public.is_nerdlyy_admin());

create or replace function public.consume_nerdlyy_test_ai_quota()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_minute integer;
  v_day integer;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('test-ai:' || v_user::text, 0));
  select count(*)::integer into v_minute from public.nerdlyy_test_ai_request_log
    where user_id = v_user and requested_at > v_now - interval '1 minute';
  select count(*)::integer into v_day from public.nerdlyy_test_ai_request_log
    where user_id = v_user and requested_at > v_now - interval '1 day';
  if v_minute >= 2 or v_day >= 20 then
    return pg_catalog.jsonb_build_object('allowed', false, 'reason', case when v_minute >= 2 then 'minute' else 'day' end);
  end if;
  insert into public.nerdlyy_test_ai_request_log(user_id, requested_at) values (v_user, v_now);
  return pg_catalog.jsonb_build_object('allowed', true, 'minuteUsed', v_minute + 1, 'dayUsed', v_day + 1);
end;
$function$;
revoke all on function public.consume_nerdlyy_test_ai_quota() from public, anon;
grant execute on function public.consume_nerdlyy_test_ai_quota() to authenticated;

create or replace function public.save_nerdlyy_test_answers(p_session_id uuid, p_answers jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_test public.nerdlyy_test_sessions%rowtype;
  v_now timestamptz;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode = '42501'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or pg_catalog.octet_length(p_answers::text) > 65536 then
    raise exception 'invalid answers payload' using errcode = '22023';
  end if;
  select * into v_test from public.nerdlyy_test_sessions
    where id = p_session_id and user_id = v_user for update;
  if not found or v_test.status <> 'in_progress' then return false; end if;
  v_now := clock_timestamp();
  if v_test.expires_at <= v_now then
    update public.nerdlyy_test_sessions set status = 'expired'
      where id = p_session_id and user_id = v_user and status = 'in_progress';
    return false;
  end if;
  update public.nerdlyy_test_sessions set answers = p_answers
    where id = p_session_id and user_id = v_user and status = 'in_progress';
  return found;
end;
$function$;
revoke all on function public.save_nerdlyy_test_answers(uuid,jsonb) from public, anon;
grant execute on function public.save_nerdlyy_test_answers(uuid,jsonb) to authenticated;

create or replace function public.submit_nerdlyy_test(p_session_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_test public.nerdlyy_test_sessions%rowtype;
  v_q jsonb;
  v_answer jsonb;
  v_expected jsonb;
  v_type text;
  v_correct integer := 0;
  v_score numeric(9,2) := 0;
  v_max numeric(9,2) := 0;
  v_earned numeric(9,2);
  v_negative numeric(9,2);
  v_review jsonb := '[]'::jsonb;
  v_index integer := 0;
  v_submitted_at timestamptz;
  v_is_correct boolean;
  v_expected_text text;
  v_answer_text text;
  v_time_taken integer;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode = '42501'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or pg_catalog.octet_length(p_answers::text) > 65536 then
    raise exception 'invalid answers payload' using errcode = '22023';
  end if;
  select * into v_test from public.nerdlyy_test_sessions where id = p_session_id and user_id = v_user for update;
  if not found then raise exception 'test session not found' using errcode = 'P0002'; end if;
  v_submitted_at := clock_timestamp();
  if v_test.status <> 'in_progress' then
    return coalesce(v_test.result, pg_catalog.jsonb_build_object('status', v_test.status, 'score', v_test.score));
  end if;
  if v_test.expires_at <= v_submitted_at then
    update public.nerdlyy_test_sessions set status = 'expired', submitted_at = v_submitted_at
      where id = p_session_id and user_id = v_user and status = 'in_progress';
    return pg_catalog.jsonb_build_object('status', 'expired');
  end if;
  for v_q in select value from pg_catalog.jsonb_array_elements(v_test.question_snapshot) loop
    v_index := v_index + 1;
    v_answer := p_answers -> (v_q ->> 'id');
    v_expected := v_q -> 'correctAnswer';
    v_type := v_q ->> 'type';
    v_earned := coalesce((v_q ->> 'marks')::numeric, 1);
    v_negative := coalesce((v_q ->> 'negativeMarks')::numeric, 0);
    v_is_correct := false;
    if v_answer is not null then
      if v_type in ('mcq','true_false') then
        v_is_correct := v_answer = v_expected;
      elsif v_type = 'multiple_select' then
        if jsonb_typeof(v_answer) = 'array' and jsonb_typeof(v_expected) = 'array' then
          v_is_correct := jsonb_array_length(v_answer) = jsonb_array_length(v_expected)
            and v_answer @> v_expected and v_expected @> v_answer;
        end if;
      elsif v_type = 'numerical' then
        v_answer_text := pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(v_answer #>> '{}')), '[[:space:]]', '', 'g');
        v_expected_text := pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(v_expected #>> '{}')), '[[:space:]]', '', 'g');
        v_is_correct := case
          when v_answer_text ~ '^[+-]?[0-9]+([.][0-9]+)?$'
            and v_expected_text ~ '^[+-]?[0-9]+([.][0-9]+)?$'
          then v_answer_text::numeric = v_expected_text::numeric
          else false end;
      elsif v_type = 'short_answer' then
        v_answer_text := pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(v_answer #>> '{}')), '[[:space:][:punct:]]', '', 'g');
        v_is_correct := exists (
          select 1 from pg_catalog.jsonb_array_elements_text(coalesce(v_q -> 'acceptedAnswers', '[]'::jsonb)) as accepted(value)
          where pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(accepted.value)), '[[:space:][:punct:]]', '', 'g') = v_answer_text
          union all select 1 where pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(v_expected #>> '{}')), '[[:space:][:punct:]]', '', 'g') = v_answer_text
        );
      end if;
    end if;
    if v_is_correct then v_correct := v_correct + 1; v_score := v_score + v_earned;
    elsif v_answer is not null then v_score := v_score - v_negative; end if;
    v_max := v_max + v_earned;
    v_review := v_review || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'id', v_q -> 'id', 'question', v_q -> 'question', 'type', v_type,
      'topic', coalesce(v_q ->> 'topic', 'General'), 'difficulty', coalesce(v_q ->> 'difficulty', 'medium'),
      'negativeMarks', coalesce((v_q ->> 'negativeMarks')::numeric, 0),
      'options', coalesce(v_q -> 'options', '[]'::jsonb), 'studentAnswer', v_answer,
      'correctAnswer', v_expected, 'explanation', coalesce(v_q -> 'explanation', ''),
      'marks', v_earned, 'earned', case when v_is_correct then v_earned else 0 end,
      'isCorrect', v_is_correct, 'rubric', coalesce(v_q -> 'rubric', '{}'::jsonb)
    ));
  end loop;
  v_score := greatest(0, v_score);
  v_time_taken := greatest(0, least(v_test.duration_seconds, floor(extract(epoch from (v_submitted_at - v_test.started_at)))::integer));
  update public.nerdlyy_test_sessions set
    answers = p_answers, status = 'submitted', submitted_at = v_submitted_at,
    score = v_score, max_score = v_max, correct_count = v_correct,
    time_taken_seconds = v_time_taken,
    result = pg_catalog.jsonb_build_object('score', v_score, 'maxScore', v_max,
      'correctCount', v_correct, 'totalCount', v_index, 'accuracy',
      case when v_index = 0 then 0 else round(v_correct::numeric / v_index * 100, 2) end,
      'timeTakenSeconds', v_time_taken, 'review', v_review, 'submittedAt', v_submitted_at)
    where id = p_session_id;
  select result into v_test.result from public.nerdlyy_test_sessions where id = p_session_id;
  return v_test.result;
end;
$function$;
revoke all on function public.submit_nerdlyy_test(uuid,jsonb) from public, anon;
grant execute on function public.submit_nerdlyy_test(uuid,jsonb) to authenticated;

create or replace function public.create_nerdlyy_ai_test_session(
  p_config jsonb, p_snapshot jsonb, p_duration_seconds integer
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  v_user uuid := auth.uid(); v_id uuid; v_started timestamptz := clock_timestamp(); v_expires timestamptz;
  v_question jsonb; v_marks numeric; v_negative numeric; v_max numeric := 0;
  v_quota_id bigint; v_seen text[] := '{}'::text[]; v_qid text; v_type text; v_answer jsonb;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode = '42501'; end if;
  if p_config is null or p_snapshot is null or jsonb_typeof(p_config) <> 'object' or jsonb_typeof(p_snapshot) <> 'array'
    or jsonb_array_length(p_snapshot) not between 5 and 50
    or pg_catalog.octet_length(p_snapshot::text) > 500000
    or p_duration_seconds is null or p_duration_seconds not between 60 and 14400 then
    raise exception 'invalid test session payload' using errcode = '22023';
  end if;
  select id into v_quota_id from public.nerdlyy_test_ai_request_log
    where user_id=v_user and consumed_at is null and requested_at > v_started - interval '5 minutes'
    order by requested_at desc limit 1 for update;
  if v_quota_id is null then raise exception 'AI generation quota ticket required' using errcode='42501'; end if;

  for v_question in select value from jsonb_array_elements(p_snapshot) loop
    v_type := v_question->>'type'; v_answer := v_question->'correctAnswer';
    v_qid := v_question->>'id';
    v_marks := (v_question->>'marks')::numeric;
    v_negative := coalesce((v_question->>'negativeMarks')::numeric,0);
    if v_qid is null or v_qid = any(v_seen) or coalesce(length(btrim(v_question->>'question')),0)=0
      or coalesce(length(btrim(v_question->>'explanation')),0)=0
      or coalesce(length(btrim(v_question->>'topic')),0)=0 or v_answer is null
      or coalesce(v_type,'') not in ('mcq','true_false','multiple_select','short_answer','numerical')
      or coalesce(v_question->>'difficulty','') not in ('easy','medium','hard')
      or v_marks is null or v_marks <= 0 or v_marks > 100
      or v_negative < 0 or v_negative > v_marks
      or jsonb_typeof(coalesce(v_question->'options','[]'::jsonb)) <> 'array'
      or jsonb_typeof(coalesce(v_question->'acceptedAnswers','[]'::jsonb)) <> 'array' then
      raise exception 'invalid AI question structure' using errcode='22023';
    end if;
    if v_type='mcq' and (jsonb_array_length(v_question->'options') < 2 or jsonb_typeof(v_answer)<>'string' or not (v_question->'options' ? (v_answer #>> '{}'))) then
      raise exception 'invalid MCQ answer options' using errcode='22023';
    elsif v_type='true_false' and jsonb_typeof(v_answer)<>'boolean' then
      raise exception 'invalid true false answer' using errcode='22023';
    elsif v_type='multiple_select' and (jsonb_array_length(v_question->'options') < 3 or jsonb_typeof(v_answer)<>'array' or jsonb_array_length(v_answer)=0 or not (v_question->'options' @> v_answer)) then
      raise exception 'invalid multiple select answer' using errcode='22023';
    elsif v_type='short_answer' and (jsonb_typeof(v_answer)<>'string' or coalesce(jsonb_typeof(v_question->'rubric'),'')<>'object' or v_question->'rubric'='{}'::jsonb) then
      raise exception 'invalid short answer rubric' using errcode='22023';
    elsif v_type='numerical' and (coalesce(jsonb_typeof(v_answer),'') not in ('string','number')
      or (jsonb_typeof(v_answer)='string' and (v_answer #>> '{}') !~ '^[+-]?[0-9]+([.][0-9]+)?$')) then
      raise exception 'invalid numerical answer' using errcode='22023';
    end if;
    v_seen := array_append(v_seen,v_qid); v_max := v_max + v_marks;
  end loop;
  update public.nerdlyy_test_ai_request_log set consumed_at=v_started where id=v_quota_id;
  delete from public.nerdlyy_test_ai_request_log where user_id=v_user and requested_at < v_started - interval '2 days';
  v_expires := v_started + pg_catalog.make_interval(secs => p_duration_seconds);
  insert into public.nerdlyy_test_sessions(user_id,mode,subject_id,config,question_snapshot,duration_seconds,expires_at,max_score,total_count)
  values(v_user,'ai',nullif(p_config->>'subjectId','')::uuid,p_config,p_snapshot,p_duration_seconds,v_expires,v_max,jsonb_array_length(p_snapshot))
  returning id into v_id;
  return pg_catalog.jsonb_build_object('id',v_id,'started_at',v_started,'expires_at',v_expires,'duration_seconds',p_duration_seconds);
end;
$function$;
revoke all on function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) from public,anon;
grant execute on function public.create_nerdlyy_ai_test_session(jsonb,jsonb,integer) to authenticated;

create or replace function public.start_nerdlyy_verified_test(
  p_subject_id uuid, p_chapter_id uuid, p_topic_id uuid, p_difficulty text,
  p_count integer, p_duration_seconds integer, p_config jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid := auth.uid(); v_snapshot jsonb; v_total integer; v_max numeric; v_id uuid; v_started timestamptz := clock_timestamp(); v_expires timestamptz;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode = '42501'; end if;
  if p_config is null or p_subject_id is null or p_count is null or p_count not between 5 and 50 or p_duration_seconds is null or p_duration_seconds not between 60 and 14400
    or coalesce(p_difficulty,'') not in ('easy','medium','hard','mixed')
    or coalesce(p_config->>'mode','') not in ('verified','quick') or jsonb_typeof(p_config) <> 'object' then
    raise exception 'invalid verified test configuration' using errcode = '22023';
  end if;
  with picked as (
    select q.* from public.nerdlyy_test_questions q
    where q.status='approved' and q.subject_id=p_subject_id
      and (p_chapter_id is null or q.chapter_id=p_chapter_id)
      and (p_topic_id is null or q.topic_id=p_topic_id)
      and (p_difficulty='mixed' or q.difficulty=p_difficulty)
      and (coalesce(p_config->>'mode','verified') <> 'quick' or q.question_type in ('mcq','true_false','multiple_select','numerical'))
    order by random() limit p_count
  )
  select pg_catalog.count(*)::integer,
    coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id',id,'question',prompt,'type',question_type,
      'options',case when jsonb_typeof(options)='array' then (select coalesce(jsonb_agg(value order by random()),'[]'::jsonb) from jsonb_array_elements(options)) else '[]'::jsonb end,
      'correctAnswer',correct_answer,'acceptedAnswers',accepted_answers,'explanation',explanation,
      'difficulty',difficulty,'topic',coalesce((select t.name from public.nerdlyy_test_topics t where t.id=topic_id),
        (select c.name from public.nerdlyy_test_chapters c where c.id=chapter_id),
        (select s.name from public.nerdlyy_test_subjects s where s.id=subject_id)),
      'marks',marks,'negativeMarks',negative_marks,'rubric',rubric
    ) order by random()),'[]'::jsonb), coalesce(sum(marks),0)
  into v_total,v_snapshot,v_max from picked;
  if v_total < p_count then raise exception 'only % approved questions match; % requested',v_total,p_count using errcode='P0002'; end if;
  v_expires := v_started + pg_catalog.make_interval(secs => p_duration_seconds);
  insert into public.nerdlyy_test_sessions(user_id,mode,subject_id,config,question_snapshot,duration_seconds,expires_at,max_score,total_count)
  values(v_user,case when p_config->>'mode'='quick' then 'quick' else 'verified' end,p_subject_id,p_config,v_snapshot,p_duration_seconds,v_expires,v_max,v_total)
  returning id into v_id;
  return pg_catalog.jsonb_build_object('session',pg_catalog.jsonb_build_object('id',v_id,'started_at',v_started,'expires_at',v_expires,'duration_seconds',p_duration_seconds),
    'questions',(select coalesce(jsonb_agg(q - array['correctAnswer','acceptedAnswers','rubric']::text[]),'[]'::jsonb) from jsonb_array_elements(v_snapshot) as elements(q)));
end;
$function$;
revoke all on function public.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) from public,anon;
grant execute on function public.start_nerdlyy_verified_test(uuid,uuid,uuid,text,integer,integer,jsonb) to authenticated;

create or replace function public.get_nerdlyy_test_session_view(p_session_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid := auth.uid(); v_test public.nerdlyy_test_sessions%rowtype;
begin
  if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
  select * into v_test from public.nerdlyy_test_sessions where id=p_session_id and user_id=v_user;
  if not found then raise exception 'test session not found' using errcode='P0002'; end if;
  return pg_catalog.jsonb_build_object('session',pg_catalog.jsonb_build_object(
    'id',v_test.id,'mode',v_test.mode,'status',v_test.status,'config',v_test.config,'startedAt',v_test.started_at,
    'expiresAt',v_test.expires_at,'durationSeconds',v_test.duration_seconds,'answers',v_test.answers,
    'score',v_test.score,'maxScore',v_test.max_score,'timeTakenSeconds',v_test.time_taken_seconds,'result',case when v_test.status='submitted' then v_test.result else null end),
    'questions',case when v_test.status='submitted' then coalesce(v_test.result->'review','[]'::jsonb)
      else (select coalesce(jsonb_agg(q - array['correctAnswer','acceptedAnswers','rubric']::text[]),'[]'::jsonb)
        from jsonb_array_elements(v_test.question_snapshot) as elements(q)) end);
end;
$function$;
revoke all on function public.get_nerdlyy_test_session_view(uuid) from public,anon;
grant execute on function public.get_nerdlyy_test_session_view(uuid) to authenticated;

insert into public.nerdlyy_test_subjects(name,slug,description,sort_order) values
 ('Physics','physics','Explore physical laws, matter, energy and motion.',10),
 ('Mathematics','mathematics','Build mathematical fluency and problem-solving.',20),
 ('Computer Science','computer-science','Understand computing, systems and algorithms.',30)
on conflict(slug) do nothing;
