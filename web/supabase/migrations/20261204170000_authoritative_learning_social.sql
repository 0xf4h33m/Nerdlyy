-- Nerdlyy authoritative learning, rewards and social foundations.
-- Apply only through a reviewed staging migration workflow. No production state is changed here.

grant usage on schema private to service_role;

create table if not exists public.nerdlyy_learning_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  timezone text not null default 'UTC',
  updated_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_learning_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in (
    'lesson_completed','lab_completed','test_completed','topic_mastered',
    'chapter_completed','classroom_study','practice_completed'
  )),
  subject_slug text,
  chapter_id text,
  topic_id text,
  source_feature text not null check (source_feature in (
    'classroom','physics_curriculum','maths_curriculum','computer_curriculum',
    'physics_lab','maths_lab','computer_lab','test_yourself','learning_path','social'
  )),
  occurred_at timestamptz not null default clock_timestamp(),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 160),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index if not exists nerdlyy_learning_events_user_time
  on public.nerdlyy_learning_events(user_id, occurred_at desc);
create index if not exists nerdlyy_learning_events_user_subject
  on public.nerdlyy_learning_events(user_id, subject_slug, event_type, occurred_at desc);
create unique index if not exists nerdlyy_learning_events_one_time_completion
  on public.nerdlyy_learning_events(user_id, event_type, subject_slug, coalesce(topic_id, ''))
  where event_type in ('lesson_completed','lab_completed','topic_mastered','chapter_completed');

create table if not exists public.nerdlyy_mastery_profiles (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_slug text not null,
  topic_id text not null,
  topic_name text not null default '',
  alpha numeric(12,4) not null default 2 check (alpha >= 2),
  beta numeric(12,4) not null default 2 check (beta >= 2),
  evidence_count integer not null default 0 check (evidence_count >= 0),
  weighted_evidence numeric(12,4) not null default 0 check (weighted_evidence >= 0),
  mastery numeric(8,6) not null default 0.5 check (mastery between 0 and 1),
  confidence numeric(8,6) not null default 0 check (confidence between 0 and 1),
  level text not null default 'unassessed' check (level in ('unassessed','foundational','developing','secure','mastered')),
  correct_streak integer not null default 0 check (correct_streak >= 0),
  next_review_at timestamptz,
  first_assessed_at timestamptz,
  last_assessed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, subject_slug, topic_id)
);
create index if not exists nerdlyy_mastery_profiles_user_review
  on public.nerdlyy_mastery_profiles(user_id, next_review_at) where evidence_count > 0;

create table if not exists public.nerdlyy_gamification_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp_total bigint not null default 0 check (xp_total >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_learning_day date,
  updated_at timestamptz not null default now()
);

create table if not exists public.nerdlyy_xp_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  learning_event_id bigint not null unique references public.nerdlyy_learning_events(id) on delete cascade,
  amount integer not null check (amount > 0 and amount <= 100),
  reason text not null check (char_length(reason) between 1 and 120),
  created_at timestamptz not null default now()
);
create index if not exists nerdlyy_xp_transactions_user_time
  on public.nerdlyy_xp_transactions(user_id, created_at desc);

create table if not exists public.nerdlyy_achievement_definitions (
  achievement_key text primary key check (achievement_key ~ '^[a-z0-9-]{2,64}$'),
  name text not null,
  description text not null,
  category text not null check (category in ('learning','labs','consistency','performance','exploration','xp')),
  condition_code text not null unique,
  created_at timestamptz not null default now()
);
insert into public.nerdlyy_achievement_definitions(achievement_key,name,description,category,condition_code) values
 ('first-lesson','First Steps','Complete your first curriculum lesson.','learning','first_lesson'),
 ('five-lessons','Bookworm','Complete five different curriculum lessons.','learning','five_lessons'),
 ('first-lab','Hands On','Complete your first validated lab.','labs','first_lab'),
 ('five-labs','Lab Regular','Complete five different validated labs.','labs','five_labs'),
 ('first-mastery','Concept Builder','Demonstrate mastery of your first topic.','performance','first_mastery'),
 ('streak-3','Warming Up','Build a three-day learning streak.','consistency','streak_3'),
 ('streak-7','On Fire','Build a seven-day learning streak.','consistency','streak_7'),
 ('test-ace','Test Ace','Score at least 90% on a server-graded test.','performance','test_ace'),
 ('three-subjects','Curious Explorer','Complete learning activities across three subjects.','exploration','three_subjects'),
 ('xp-500','Rising Star','Earn 500 verified XP.','xp','xp_500')
on conflict (achievement_key) do update set
 name = excluded.name, description = excluded.description,
 category = excluded.category, condition_code = excluded.condition_code;

create table if not exists public.nerdlyy_user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null references public.nerdlyy_achievement_definitions(achievement_key) on delete restrict,
  awarded_at timestamptz not null default now(),
  evidence jsonb not null default '{}'::jsonb check (jsonb_typeof(evidence) = 'object'),
  primary key (user_id, achievement_key)
);
create index if not exists nerdlyy_user_achievements_time
  on public.nerdlyy_user_achievements(user_id, awarded_at desc);

-- Friendship is an explicit, accepted relationship. Connect channel membership is not friendship.
create table if not exists public.nerdlyy_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> recipient_id),
  unique (requester_id, recipient_id)
);
create index if not exists nerdlyy_friend_requests_recipient
  on public.nerdlyy_friend_requests(recipient_id, status, created_at desc);
create unique index if not exists nerdlyy_friend_requests_pending_pair
  on public.nerdlyy_friend_requests(least(requester_id,recipient_id),greatest(requester_id,recipient_id))
  where status='pending';
create table if not exists public.nerdlyy_friendships (
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_low, user_high),
  check (user_low < user_high)
);

create table if not exists public.nerdlyy_friend_challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  subject_slug text not null check (subject_slug in ('physics','mathematics','computer-science')),
  topic_id text,
  status text not null default 'pending' check (status in ('pending','accepted','declined','completed','expired')),
  deadline_at timestamptz not null default (now() + interval '7 days'),
  winner_id uuid references auth.users(id) on delete set null,
  result jsonb not null default '{}'::jsonb check (jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz,
  check (creator_id <> invitee_id)
);
create index if not exists nerdlyy_friend_challenges_creator
  on public.nerdlyy_friend_challenges(creator_id, created_at desc);
create index if not exists nerdlyy_friend_challenges_invitee
  on public.nerdlyy_friend_challenges(invitee_id, status, created_at desc);

create table if not exists public.nerdlyy_friend_challenge_attempts (
  challenge_id uuid not null references public.nerdlyy_friend_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  test_session_id uuid not null unique references public.nerdlyy_test_sessions(id) on delete cascade,
  score numeric(9,2) not null check (score >= 0),
  max_score numeric(9,2) not null check (max_score > 0),
  accuracy numeric(8,4) not null check (accuracy between 0 and 100),
  completed_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

create table if not exists public.nerdlyy_learning_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null references public.nerdlyy_achievement_definitions(achievement_key) on delete restrict,
  channel_id uuid not null references public.nerdlyy_connect_channels(id) on delete cascade,
  message_id uuid references public.nerdlyy_connect_messages(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(user_id, achievement_key, channel_id)
);

alter table public.nerdlyy_connect_notifications
  drop constraint if exists nerdlyy_connect_notifications_kind_check;
alter table public.nerdlyy_connect_notifications
  add constraint nerdlyy_connect_notifications_kind_check
  check (kind in ('mention','reply','announcement','moderation','friend_request','challenge_invite','challenge_update','achievement_shared'));
alter table public.nerdlyy_connect_notifications
  add column if not exists reference_type text,
  add column if not exists reference_id uuid;
create index if not exists nerdlyy_connect_notifications_reference
  on public.nerdlyy_connect_notifications(user_id, reference_type, reference_id)
  where reference_id is not null;

alter table public.nerdlyy_learning_settings enable row level security;
alter table public.nerdlyy_learning_events enable row level security;
alter table public.nerdlyy_mastery_profiles enable row level security;
alter table public.nerdlyy_gamification_profiles enable row level security;
alter table public.nerdlyy_xp_transactions enable row level security;
alter table public.nerdlyy_achievement_definitions enable row level security;
alter table public.nerdlyy_user_achievements enable row level security;
alter table public.nerdlyy_friend_requests enable row level security;
alter table public.nerdlyy_friendships enable row level security;
alter table public.nerdlyy_friend_challenges enable row level security;
alter table public.nerdlyy_friend_challenge_attempts enable row level security;
alter table public.nerdlyy_learning_shares enable row level security;

revoke all on public.nerdlyy_learning_settings, public.nerdlyy_learning_events,
 public.nerdlyy_mastery_profiles, public.nerdlyy_gamification_profiles,
 public.nerdlyy_xp_transactions, public.nerdlyy_achievement_definitions,
 public.nerdlyy_user_achievements, public.nerdlyy_friend_requests,
 public.nerdlyy_friendships, public.nerdlyy_friend_challenges,
 public.nerdlyy_friend_challenge_attempts, public.nerdlyy_learning_shares
from public, anon, authenticated;
grant select on public.nerdlyy_learning_events, public.nerdlyy_mastery_profiles,
 public.nerdlyy_gamification_profiles, public.nerdlyy_xp_transactions,
 public.nerdlyy_achievement_definitions, public.nerdlyy_user_achievements,
 public.nerdlyy_friend_requests, public.nerdlyy_friendships,
 public.nerdlyy_friend_challenges, public.nerdlyy_friend_challenge_attempts,
 public.nerdlyy_learning_shares to authenticated;
grant select on public.nerdlyy_learning_settings to authenticated;
grant all on public.nerdlyy_learning_settings, public.nerdlyy_learning_events,
 public.nerdlyy_mastery_profiles, public.nerdlyy_gamification_profiles,
 public.nerdlyy_xp_transactions, public.nerdlyy_user_achievements,
 public.nerdlyy_friend_requests, public.nerdlyy_friendships,
 public.nerdlyy_friend_challenges, public.nerdlyy_friend_challenge_attempts,
 public.nerdlyy_learning_shares to service_role;

create policy "Learners read own timezone setting" on public.nerdlyy_learning_settings
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners read own learning records" on public.nerdlyy_learning_events
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners read own mastery" on public.nerdlyy_mastery_profiles
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners read own gamification" on public.nerdlyy_gamification_profiles
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners read own XP ledger" on public.nerdlyy_xp_transactions
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Achievement catalog is public" on public.nerdlyy_achievement_definitions
 for select to authenticated using (true);
create policy "Learners read own achievements" on public.nerdlyy_user_achievements
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners read own friend requests" on public.nerdlyy_friend_requests
 for select to authenticated using ((select auth.uid()) in (requester_id, recipient_id));
create policy "Friends read own relationship" on public.nerdlyy_friendships
 for select to authenticated using ((select auth.uid()) in (user_low, user_high));
create policy "Participants read friend challenges" on public.nerdlyy_friend_challenges
 for select to authenticated using ((select auth.uid()) in (creator_id, invitee_id));
create policy "Participants read challenge attempts" on public.nerdlyy_friend_challenge_attempts
 for select to authenticated using (
   (select auth.uid()) = user_id or exists (
     select 1 from public.nerdlyy_friend_challenges c
     where c.id = challenge_id and (select auth.uid()) in (c.creator_id,c.invitee_id)
   )
 );
create policy "Learners read own achievement shares" on public.nerdlyy_learning_shares
 for select to authenticated using ((select auth.uid()) = user_id);

create or replace function private.evaluate_nerdlyy_achievements(p_user_id uuid)
returns integer language plpgsql security definer set search_path = '' as $function$
declare v_awarded integer := 0; v_xp bigint := 0; v_streak integer := 0; v_lessons integer := 0; v_labs integer := 0; v_subjects integer := 0; v_aces integer := 0; v_mastered integer := 0;
begin
  select coalesce(xp_total,0),coalesce(current_streak,0) into v_xp,v_streak
    from public.nerdlyy_gamification_profiles where user_id=p_user_id;
  select count(*) filter (where event_type='lesson_completed'),
         count(*) filter (where event_type='lab_completed'),
         count(distinct subject_slug) filter (where subject_slug in ('physics','mathematics','computer-science')
           and (event_type<>'test_completed' or metadata->>'mode' in ('verified','quick'))),
         count(*) filter (where event_type='test_completed' and metadata->>'mode' in ('verified','quick') and coalesce((metadata->>'accuracy')::numeric,0)>=90)
    into v_lessons,v_labs,v_subjects,v_aces
    from public.nerdlyy_learning_events where user_id=p_user_id;
  select count(*) into v_mastered from public.nerdlyy_mastery_profiles
    where user_id=p_user_id and level='mastered';
  with eligible(achievement_key,condition_met,evidence) as (
    values
      ('first-lesson',v_lessons>=1,jsonb_build_object('lessons',v_lessons)),
      ('five-lessons',v_lessons>=5,jsonb_build_object('lessons',v_lessons)),
      ('first-lab',v_labs>=1,jsonb_build_object('labs',v_labs)),
      ('five-labs',v_labs>=5,jsonb_build_object('labs',v_labs)),
      ('first-mastery',v_mastered>=1,jsonb_build_object('masteredTopics',v_mastered)),
      ('streak-3',v_streak>=3,jsonb_build_object('currentStreak',v_streak)),
      ('streak-7',v_streak>=7,jsonb_build_object('currentStreak',v_streak)),
      ('test-ace',v_aces>=1,jsonb_build_object('highAccuracyTests',v_aces)),
      ('three-subjects',v_subjects>=3,jsonb_build_object('subjects',v_subjects)),
      ('xp-500',v_xp>=500,jsonb_build_object('verifiedXp',v_xp))
  ), inserted as (
    insert into public.nerdlyy_user_achievements(user_id,achievement_key,evidence)
    select p_user_id,achievement_key,evidence from eligible where condition_met
    on conflict(user_id,achievement_key) do nothing returning 1
  ) select count(*)::integer into v_awarded from inserted;
  return v_awarded;
end;
$function$;

create or replace function private.process_nerdlyy_learning_event()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  v_reward integer := 0;
  v_reason text := '';
  v_timezone text := 'UTC';
  v_local_day date;
  v_profile public.nerdlyy_gamification_profiles%rowtype;
begin
  if new.event_type='lesson_completed' then v_reward:=15; v_reason:='Curriculum lesson completed';
  elsif new.event_type='lab_completed' then v_reward:=25; v_reason:='Validated lab completed';
  elsif new.event_type='test_completed' and new.metadata->>'mode' in ('verified','quick') then v_reward:=5; v_reason:='Server-graded test completed';
  elsif new.event_type='topic_mastered' then v_reward:=20; v_reason:='Topic mastery achieved';
  elsif new.event_type='chapter_completed' then v_reward:=30; v_reason:='Chapter completed';
  elsif new.event_type='practice_completed' then v_reward:=15; v_reason:='Friend challenge completed';
  end if;

  select timezone into v_timezone from public.nerdlyy_learning_settings where user_id=new.user_id;
  v_timezone:=coalesce(v_timezone,'UTC');
  v_local_day:=(new.occurred_at at time zone v_timezone)::date;

  insert into public.nerdlyy_gamification_profiles(user_id)
  values(new.user_id) on conflict(user_id) do nothing;
  select * into v_profile from public.nerdlyy_gamification_profiles
    where user_id=new.user_id for update;

  if new.event_type in ('lesson_completed','lab_completed','topic_mastered','chapter_completed','practice_completed')
    or (new.event_type='test_completed' and new.metadata->>'mode' in ('verified','quick')) then
    if v_profile.last_learning_day is null then
      update public.nerdlyy_gamification_profiles set current_streak=1,best_streak=greatest(best_streak,1),
        last_learning_day=v_local_day,updated_at=now() where user_id=new.user_id;
    elsif v_profile.last_learning_day < v_local_day then
      update public.nerdlyy_gamification_profiles set
        current_streak=case when v_profile.last_learning_day=v_local_day-1 then current_streak+1 else 1 end,
        best_streak=greatest(best_streak,case when v_profile.last_learning_day=v_local_day-1 then current_streak+1 else 1 end),
        last_learning_day=v_local_day,updated_at=now() where user_id=new.user_id;
    end if;
  end if;

  if v_reward>0 then
    insert into public.nerdlyy_xp_transactions(user_id,learning_event_id,amount,reason)
    values(new.user_id,new.id,v_reward,v_reason)
    on conflict(learning_event_id) do nothing;
    if found then
      update public.nerdlyy_gamification_profiles
        set xp_total=xp_total+v_reward,updated_at=now() where user_id=new.user_id;
    end if;
  end if;
  perform private.evaluate_nerdlyy_achievements(new.user_id);
  return new;
end;
$function$;
drop trigger if exists nerdlyy_learning_event_processor on public.nerdlyy_learning_events;
create trigger nerdlyy_learning_event_processor after insert on public.nerdlyy_learning_events
for each row execute function private.process_nerdlyy_learning_event();

create or replace function private.record_nerdlyy_learning_event(
  p_user_id uuid,p_event_type text,p_subject_slug text,p_chapter_id text,p_topic_id text,
  p_source_feature text,p_idempotency_key text,p_metadata jsonb default '{}'::jsonb,
  p_occurred_at timestamptz default clock_timestamp()
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_id bigint; v_existing bigint; v_inserted boolean:=false;
begin
  if p_user_id is null then
    raise exception 'server authorization required' using errcode='42501';
  end if;
  if coalesce(p_event_type,'') not in ('lesson_completed','lab_completed','test_completed','topic_mastered','chapter_completed','classroom_study','practice_completed')
    or coalesce(p_source_feature,'') not in ('classroom','physics_curriculum','maths_curriculum','computer_curriculum','physics_lab','maths_lab','computer_lab','test_yourself','learning_path','social')
    or coalesce(p_idempotency_key,'') !~ '^[A-Za-z0-9._:-]{8,160}$'
    or p_metadata is null or jsonb_typeof(p_metadata)<>'object'
    or octet_length(p_metadata::text)>4096
    or (p_subject_slug is not null and p_subject_slug not in ('physics','mathematics','computer-science','custom')) then
    raise exception 'invalid learning event' using errcode='22023';
  end if;
  insert into public.nerdlyy_learning_events(user_id,event_type,subject_slug,chapter_id,topic_id,source_feature,idempotency_key,metadata,occurred_at)
  values(p_user_id,p_event_type,p_subject_slug,left(p_chapter_id,128),left(p_topic_id,128),p_source_feature,p_idempotency_key,p_metadata,p_occurred_at)
  on conflict(user_id,idempotency_key) do nothing returning id into v_id;
  if v_id is not null then v_inserted:=true;
  else select id into v_existing from public.nerdlyy_learning_events where user_id=p_user_id and idempotency_key=p_idempotency_key;
    v_id:=v_existing;
  end if;
  return jsonb_build_object('id',v_id,'inserted',v_inserted);
end;
$function$;
revoke all on function private.record_nerdlyy_learning_event(uuid,text,text,text,text,text,text,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function private.record_nerdlyy_learning_event(uuid,text,text,text,text,text,text,jsonb,timestamptz) to service_role;
create or replace function public.record_nerdlyy_learning_event(
  p_user_id uuid,p_event_type text,p_subject_slug text,p_chapter_id text,p_topic_id text,
  p_source_feature text,p_idempotency_key text,p_metadata jsonb default '{}'::jsonb,
  p_occurred_at timestamptz default clock_timestamp()
) returns jsonb language sql security invoker set search_path = ''
as $function$ select private.record_nerdlyy_learning_event(p_user_id,p_event_type,p_subject_slug,p_chapter_id,p_topic_id,p_source_feature,p_idempotency_key,p_metadata,p_occurred_at); $function$;
revoke all on function public.record_nerdlyy_learning_event(uuid,text,text,text,text,text,text,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.record_nerdlyy_learning_event(uuid,text,text,text,text,text,text,jsonb,timestamptz) to service_role;

create or replace function private.handle_nerdlyy_test_submission()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  v_subject_slug text;
  v_topic_id text;
  v_topic_name text;
  v_item jsonb;
  v_question public.nerdlyy_test_questions%rowtype;
  v_is_correct boolean;
  v_weight numeric;
  v_alpha numeric;
  v_beta numeric;
  v_evidence integer;
  v_mastery numeric;
  v_confidence numeric;
  v_level text;
  v_old_level text;
  v_streak integer;
  v_interval integer;
  v_challenge_id uuid;
  v_challenge public.nerdlyy_friend_challenges%rowtype;
  v_accuracy numeric;
  v_winner uuid;
  v_completed integer;
begin
  if old.status<>'in_progress' or new.status<>'submitted' or new.submitted_at is null then return new; end if;
  select slug into v_subject_slug from public.nerdlyy_test_subjects where id=new.subject_id;
  perform private.record_nerdlyy_learning_event(new.user_id,'test_completed',
    coalesce(v_subject_slug,'custom'),null,null,'test_yourself',
    'test-completed:'||new.id::text,
    jsonb_build_object('mode',new.mode,'accuracy',coalesce((new.result->>'accuracy')::numeric,0),
      'score',new.score,'maxScore',new.max_score,'totalCount',new.total_count),new.submitted_at);

  if new.mode in ('verified','quick') then
  for v_item in select value from jsonb_array_elements(coalesce(new.result->'review','[]'::jsonb)) loop
    if v_item->'studentAnswer' is null or v_item->'studentAnswer'='null'::jsonb then continue; end if;
    v_topic_id:=null;
    v_topic_name:=left(coalesce(v_item->>'topic',''),140);
    if (v_item->>'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
      select * into v_question from public.nerdlyy_test_questions where id=(v_item->>'id')::uuid;
      if found and v_question.topic_id is not null then
        v_topic_id:=v_question.topic_id::text;
        select t.name into v_topic_name from public.nerdlyy_test_topics t where t.id=v_question.topic_id;
      end if;
    end if;
    if v_topic_id is null and coalesce(new.config->>'topicId','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
      v_topic_id:=new.config->>'topicId';
    end if;
    if v_topic_id is null and coalesce(v_topic_name,'')<>'' and new.subject_id is not null then
      select t.id::text into v_topic_id from public.nerdlyy_test_topics t
        join public.nerdlyy_test_chapters c on c.id=t.chapter_id
        where c.subject_id=new.subject_id and t.is_active and c.is_active
          and lower(btrim(t.name))=lower(btrim(v_topic_name))
          and (coalesce(new.config->>'chapterId','')='' or c.id::text=new.config->>'chapterId')
        order by t.sort_order limit 1;
    end if;
    if v_topic_id is null then continue; end if;

    v_is_correct:=coalesce((v_item->>'isCorrect')::boolean,false);
    v_weight:=case lower(coalesce(v_item->>'difficulty','medium')) when 'easy' then 0.8 when 'hard' then 1.2 else 1 end;
    v_alpha:=2+(case when v_is_correct then v_weight else 0 end);
    v_beta:=2+(case when v_is_correct then 0 else v_weight end);
    select alpha,beta,level,correct_streak,evidence_count into v_alpha,v_beta,v_old_level,v_streak,v_evidence
      from public.nerdlyy_mastery_profiles
      where user_id=new.user_id and subject_slug=coalesce(v_subject_slug,'custom') and topic_id=v_topic_id
      for update;
    if not found then
      v_alpha:=2; v_beta:=2; v_old_level:='unassessed'; v_streak:=0; v_evidence:=0;
    end if;
    if v_is_correct then v_alpha:=v_alpha+v_weight; else v_beta:=v_beta+v_weight; end if;
    v_evidence:=coalesce(v_evidence,0)+1;
    v_streak:=case when v_is_correct then coalesce(v_streak,0)+1 else 0 end;
    v_mastery:=v_alpha/(v_alpha+v_beta);
    v_confidence:=1-exp(-((v_evidence * v_weight)/5.0));
    v_level:=case when v_mastery<0.45 then 'foundational'
      when v_mastery<0.65 then 'developing'
      when v_mastery<0.82 then 'secure'
      when v_evidence>=3 and v_confidence>=0.45 then 'mastered' else 'secure' end;
    v_interval:=case when not v_is_correct then 1 when lower(coalesce(v_item->>'difficulty','medium'))='easy' then 2
      else least(60,(array[1,3,7,14,30,60])[least(greatest(v_streak,1),6)]) end;
    insert into public.nerdlyy_mastery_profiles(user_id,subject_slug,topic_id,topic_name,alpha,beta,evidence_count,weighted_evidence,mastery,confidence,level,correct_streak,next_review_at,first_assessed_at,last_assessed_at,updated_at)
    values(new.user_id,coalesce(v_subject_slug,'custom'),v_topic_id,v_topic_name,v_alpha,v_beta,v_evidence,v_evidence*v_weight,v_mastery,v_confidence,v_level,v_streak,new.submitted_at+make_interval(days=>v_interval),new.submitted_at,new.submitted_at,new.submitted_at)
    on conflict(user_id,subject_slug,topic_id) do update set topic_name=excluded.topic_name,
      alpha=excluded.alpha,beta=excluded.beta,evidence_count=public.nerdlyy_mastery_profiles.evidence_count+1,
      weighted_evidence=public.nerdlyy_mastery_profiles.weighted_evidence+v_weight,
      mastery=excluded.mastery,confidence=1-exp(-((public.nerdlyy_mastery_profiles.weighted_evidence+v_weight)/5.0)),
      level=case when excluded.mastery<0.45 then 'foundational' when excluded.mastery<0.65 then 'developing'
        when excluded.mastery<0.82 then 'secure'
        when public.nerdlyy_mastery_profiles.evidence_count+1>=3 and (1-exp(-((public.nerdlyy_mastery_profiles.weighted_evidence+v_weight)/5.0)))>=0.45 then 'mastered' else 'secure' end,
      correct_streak=case when v_is_correct then public.nerdlyy_mastery_profiles.correct_streak+1 else 0 end,
      next_review_at=excluded.next_review_at,last_assessed_at=excluded.last_assessed_at,updated_at=now();
    if v_old_level is distinct from 'mastered' then
      select level into v_level from public.nerdlyy_mastery_profiles where user_id=new.user_id and subject_slug=coalesce(v_subject_slug,'custom') and topic_id=v_topic_id;
      if v_level='mastered' then
        perform private.record_nerdlyy_learning_event(new.user_id,'topic_mastered',coalesce(v_subject_slug,'custom'),null,v_topic_id,'test_yourself',
          'topic-mastered:'||new.user_id::text||':'||coalesce(v_subject_slug,'custom')||':'||v_topic_id,
          jsonb_build_object('topicName',v_topic_name,'evidence','server_graded_assessments'),new.submitted_at);
      end if;
    end if;
  end loop;
  end if;

  -- Only an accepted two-person challenge with a server-graded compatible test can receive a result.
  if coalesce(new.config->>'challengeId','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    v_challenge_id:=(new.config->>'challengeId')::uuid;
    select * into v_challenge from public.nerdlyy_friend_challenges where id=v_challenge_id for update;
    if found and v_challenge.status='accepted' and v_challenge.deadline_at>new.submitted_at
      and new.mode in ('verified','quick')
      and (new.user_id=v_challenge.creator_id or new.user_id=v_challenge.invitee_id)
      and v_subject_slug=v_challenge.subject_slug
      and (v_challenge.topic_id is null or new.config->>'topicId'=v_challenge.topic_id) then
      v_accuracy:=coalesce((new.result->>'accuracy')::numeric,0);
      insert into public.nerdlyy_friend_challenge_attempts(challenge_id,user_id,test_session_id,score,max_score,accuracy,completed_at)
      values(v_challenge.id,new.user_id,new.id,new.score,new.max_score,v_accuracy,new.submitted_at)
      on conflict(challenge_id,user_id) do nothing;
      select count(*) into v_completed from public.nerdlyy_friend_challenge_attempts where challenge_id=v_challenge.id;
      if v_completed=2 then
        select user_id into v_winner from public.nerdlyy_friend_challenge_attempts
          where challenge_id=v_challenge.id order by (score/nullif(max_score,0)) desc,completed_at asc limit 1;
        update public.nerdlyy_friend_challenges set status='completed',winner_id=v_winner,completed_at=now(),
          result=jsonb_build_object('winnerId',v_winner,'participants',
            (select coalesce(jsonb_agg(jsonb_build_object('userId',user_id,'accuracy',accuracy,'score',score,'maxScore',max_score) order by accuracy desc,completed_at asc),'[]'::jsonb)
              from public.nerdlyy_friend_challenge_attempts where challenge_id=v_challenge.id))
          where id=v_challenge.id;
        perform private.record_nerdlyy_learning_event(v_challenge.creator_id,'practice_completed',v_challenge.subject_slug,null,v_challenge.topic_id,'social',
          'friend-challenge-complete:'||v_challenge.id::text||':'||v_challenge.creator_id::text,
          jsonb_build_object('challengeId',v_challenge.id,'winnerId',v_winner,'evidence','server_graded_test'),now());
        perform private.record_nerdlyy_learning_event(v_challenge.invitee_id,'practice_completed',v_challenge.subject_slug,null,v_challenge.topic_id,'social',
          'friend-challenge-complete:'||v_challenge.id::text||':'||v_challenge.invitee_id::text,
          jsonb_build_object('challengeId',v_challenge.id,'winnerId',v_winner,'evidence','server_graded_test'),now());
        insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
          values(v_challenge.creator_id,'challenge_update','Challenge completed','Your friend challenge has finished.','challenge',v_challenge.id),
                (v_challenge.invitee_id,'challenge_update','Challenge completed','Your friend challenge has finished.','challenge',v_challenge.id);
      end if;
    end if;
  end if;
  return new;
end;
$function$;
drop trigger if exists nerdlyy_test_submission_learning on public.nerdlyy_test_sessions;
create trigger nerdlyy_test_submission_learning after update of status on public.nerdlyy_test_sessions
for each row when (old.status='in_progress' and new.status='submitted')
execute function private.handle_nerdlyy_test_submission();

create or replace function private.notify_nerdlyy_achievement()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare v_name text;
begin
  select name into v_name from public.nerdlyy_achievement_definitions where achievement_key=new.achievement_key;
  insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
  values(new.user_id,'achievement_shared','Achievement unlocked',coalesce(v_name,'A new achievement')||' has been verified.','achievement',null);
  return new;
end;
$function$;
drop trigger if exists nerdlyy_achievement_notification on public.nerdlyy_user_achievements;
create trigger nerdlyy_achievement_notification after insert on public.nerdlyy_user_achievements
for each row execute function private.notify_nerdlyy_achievement();

create or replace function public.set_nerdlyy_learning_timezone(p_timezone text)
returns boolean language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid();
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 if p_timezone is null or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_timezone) then
   raise exception 'invalid timezone' using errcode='22023';
 end if;
 insert into public.nerdlyy_learning_settings(user_id,timezone,updated_at)
 values(v_user,p_timezone,now()) on conflict(user_id) do update set timezone=excluded.timezone,updated_at=now();
 return true;
end;
$function$;
revoke all on function public.set_nerdlyy_learning_timezone(text) from public,anon;
grant execute on function public.set_nerdlyy_learning_timezone(text) to authenticated;

create or replace function public.request_nerdlyy_friend(p_target_user_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_id uuid; v_recent integer; v_existing public.nerdlyy_friend_requests%rowtype;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 if p_target_user_id is null or p_target_user_id=v_user or not exists(select 1 from auth.users where id=p_target_user_id and deleted_at is null and email_confirmed_at is not null) then
   raise exception 'invalid friend target' using errcode='22023';
 end if;
 if exists(select 1 from public.nerdlyy_connect_blocks where (blocker_id=v_user and blocked_id=p_target_user_id) or (blocker_id=p_target_user_id and blocked_id=v_user)) then
   raise exception 'friend requests are unavailable' using errcode='42501';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
   'nerdlyy-friend:'||least(v_user,p_target_user_id)::text||':'||greatest(v_user,p_target_user_id)::text,0));
 if exists(select 1 from public.nerdlyy_friendships where user_low=least(v_user,p_target_user_id) and user_high=greatest(v_user,p_target_user_id)) then
   return jsonb_build_object('status','accepted','alreadyFriends',true);
 end if;
 select * into v_existing from public.nerdlyy_friend_requests where
   (requester_id=v_user and recipient_id=p_target_user_id) or (requester_id=p_target_user_id and recipient_id=v_user)
   order by created_at desc limit 1;
 if found and v_existing.status='pending' then
   if v_existing.requester_id=p_target_user_id and v_existing.recipient_id=v_user then
     update public.nerdlyy_friend_requests set status='accepted',responded_at=now() where id=v_existing.id;
     insert into public.nerdlyy_friendships(user_low,user_high)
       values(least(v_user,p_target_user_id),greatest(v_user,p_target_user_id)) on conflict do nothing;
     insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
       values(p_target_user_id,'friend_request','Friend request accepted','You are now connected as friends.','friend_request',v_existing.id);
     return jsonb_build_object('id',v_existing.id,'status','accepted','reciprocal',true);
   end if;
   return jsonb_build_object('id',v_existing.id,'status','pending','duplicate',true);
 end if;
 select count(*)::integer into v_recent from public.nerdlyy_friend_requests
   where requester_id=v_user and created_at>now()-interval '24 hours';
 if v_recent>=25 then raise exception 'friend request limit reached; try again tomorrow' using errcode='P0001'; end if;
 insert into public.nerdlyy_friend_requests(requester_id,recipient_id,status)
 values(v_user,p_target_user_id,'pending')
 on conflict(requester_id,recipient_id) do update set status='pending',created_at=now(),responded_at=null
 returning id into v_id;
 insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
 values(p_target_user_id,'friend_request','Friend request','A learner sent you a friend request.','friend_request',v_id);
 return jsonb_build_object('id',v_id,'status','pending');
end;
$function$;
revoke all on function public.request_nerdlyy_friend(uuid) from public,anon;
grant execute on function public.request_nerdlyy_friend(uuid) to authenticated;

create or replace function public.respond_nerdlyy_friend_request(p_request_id uuid,p_accept boolean)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_request public.nerdlyy_friend_requests%rowtype;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 select * into v_request from public.nerdlyy_friend_requests where id=p_request_id and recipient_id=v_user for update;
 if not found or v_request.status<>'pending' then raise exception 'friend request unavailable' using errcode='P0002'; end if;
 update public.nerdlyy_friend_requests set status=case when p_accept then 'accepted' else 'declined' end,responded_at=now() where id=p_request_id;
 if p_accept then
   insert into public.nerdlyy_friendships(user_low,user_high)
   values(least(v_request.requester_id,v_request.recipient_id),greatest(v_request.requester_id,v_request.recipient_id))
   on conflict do nothing;
 end if;
 insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
 values(v_request.requester_id,'friend_request',case when p_accept then 'Friend request accepted' else 'Friend request declined' end,
   case when p_accept then 'You are now connected as friends.' else 'Your friend request was declined.' end,'friend_request',p_request_id);
 return jsonb_build_object('status',case when p_accept then 'accepted' else 'declined' end);
end;
$function$;
revoke all on function public.respond_nerdlyy_friend_request(uuid,boolean) from public,anon;
grant execute on function public.respond_nerdlyy_friend_request(uuid,boolean) to authenticated;

create or replace function public.create_nerdlyy_friend_challenge(
 p_friend_id uuid,p_subject_slug text,p_topic_id text default null,p_deadline_at timestamptz default (now()+interval '7 days')
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_id uuid; v_recent integer;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 if p_friend_id is null or p_subject_slug not in ('physics','mathematics','computer-science')
   or p_deadline_at<=now() or p_deadline_at>now()+interval '30 days'
   or (p_topic_id is not null and length(p_topic_id)>128) then
   raise exception 'invalid challenge details' using errcode='22023';
 end if;
 if not exists(select 1 from public.nerdlyy_friendships where user_low=least(v_user,p_friend_id) and user_high=greatest(v_user,p_friend_id)) then
   raise exception 'you can challenge accepted friends only' using errcode='42501';
 end if;
 if exists(select 1 from public.nerdlyy_connect_blocks where (blocker_id=v_user and blocked_id=p_friend_id) or (blocker_id=p_friend_id and blocked_id=v_user)) then
   raise exception 'challenge unavailable' using errcode='42501';
 end if;
 if p_topic_id is not null and not exists(
   select 1 from public.nerdlyy_test_topics t join public.nerdlyy_test_chapters c on c.id=t.chapter_id
   join public.nerdlyy_test_subjects s on s.id=c.subject_id
   where t.id::text=p_topic_id and s.slug=p_subject_slug and t.is_active and c.is_active) then
   raise exception 'challenge topic does not belong to the selected subject' using errcode='22023';
 end if;
 select count(*)::integer into v_recent from public.nerdlyy_friend_challenges
   where creator_id=v_user and created_at>now()-interval '24 hours';
 if v_recent>=12 then raise exception 'challenge invitation limit reached; try again tomorrow' using errcode='P0001'; end if;
 insert into public.nerdlyy_friend_challenges(creator_id,invitee_id,subject_slug,topic_id,deadline_at)
 values(v_user,p_friend_id,p_subject_slug,p_topic_id,p_deadline_at) returning id into v_id;
 insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
 values(p_friend_id,'challenge_invite','Friend challenge invitation','A friend invited you to a verified learning challenge.','challenge',v_id);
 return jsonb_build_object('id',v_id,'status','pending');
end;
$function$;
revoke all on function public.create_nerdlyy_friend_challenge(uuid,text,text,timestamptz) from public,anon;
grant execute on function public.create_nerdlyy_friend_challenge(uuid,text,text,timestamptz) to authenticated;

create or replace function public.respond_nerdlyy_friend_challenge(p_challenge_id uuid,p_accept boolean)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_challenge public.nerdlyy_friend_challenges%rowtype;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 select * into v_challenge from public.nerdlyy_friend_challenges where id=p_challenge_id and invitee_id=v_user for update;
 if not found or v_challenge.status<>'pending' or v_challenge.deadline_at<=now() then
   raise exception 'challenge invitation unavailable' using errcode='P0002';
 end if;
 update public.nerdlyy_friend_challenges set status=case when p_accept then 'accepted' else 'declined' end,
   accepted_at=case when p_accept then now() else null end where id=p_challenge_id;
 insert into public.nerdlyy_connect_notifications(user_id,kind,title,body,reference_type,reference_id)
 values(v_challenge.creator_id,'challenge_update',case when p_accept then 'Challenge accepted' else 'Challenge declined' end,
   case when p_accept then 'Your friend accepted the learning challenge.' else 'Your friend declined the learning challenge.' end,'challenge',p_challenge_id);
 return jsonb_build_object('status',case when p_accept then 'accepted' else 'declined' end);
end;
$function$;
revoke all on function public.respond_nerdlyy_friend_challenge(uuid,boolean) from public,anon;
grant execute on function public.respond_nerdlyy_friend_challenge(uuid,boolean) to authenticated;

create or replace function public.share_nerdlyy_achievement(
 p_achievement_key text,p_channel_id uuid,p_client_nonce uuid
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_name text; v_message_id uuid; v_share_id uuid; v_content text;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 if p_client_nonce is null or not private.nerdlyy_connect_is_member(p_channel_id,v_user)
   or not exists(select 1 from public.nerdlyy_connect_channels where id=p_channel_id and is_archived=false)
   or not exists(select 1 from public.nerdlyy_user_achievements where user_id=v_user and achievement_key=p_achievement_key) then
   raise exception 'achievement share is unavailable' using errcode='42501';
 end if;
 if exists(select 1 from public.nerdlyy_connect_channels where id=p_channel_id and (is_read_only or is_announcement))
   and not exists(select 1 from public.nerdlyy_connect_memberships where channel_id=p_channel_id and user_id=v_user and role='moderator') then
   raise exception 'this Connect channel does not allow member posts' using errcode='42501';
 end if;
 if exists(select 1 from public.nerdlyy_connect_restrictions where user_id=v_user and (chat_banned or (chat_until is not null and chat_until>now()))) then
   raise exception 'community messaging is restricted' using errcode='42501';
 end if;
 select name into v_name from public.nerdlyy_achievement_definitions where achievement_key=p_achievement_key;
 v_content:='I unlocked the "'||v_name||'" achievement on Nerdlyy. 🎉';
 insert into public.nerdlyy_learning_shares(user_id,achievement_key,channel_id)
 values(v_user,p_achievement_key,p_channel_id)
 on conflict(user_id,achievement_key,channel_id) do nothing returning id into v_share_id;
 if v_share_id is null then
   select id,message_id into v_share_id,v_message_id from public.nerdlyy_learning_shares
     where user_id=v_user and achievement_key=p_achievement_key and channel_id=p_channel_id;
   return jsonb_build_object('shareId',v_share_id,'messageId',v_message_id,'duplicate',true);
 end if;
 if not public.consume_nerdlyy_connect_rate_limit(v_user,'message') then
   raise exception 'community message rate limit reached; please wait before sharing again' using errcode='P0001';
 end if;
 insert into public.nerdlyy_connect_messages(channel_id,user_id,client_nonce,content)
 values(p_channel_id,v_user,p_client_nonce,v_content) returning id into v_message_id;
 update public.nerdlyy_learning_shares set message_id=v_message_id where id=v_share_id;
 insert into public.nerdlyy_connect_notifications(user_id,channel_id,message_id,kind,title,body,reference_type,reference_id)
 select m.user_id,p_channel_id,v_message_id,'achievement_shared','Achievement unlocked','A learner shared a verified achievement.','achievement_share',v_share_id
 from public.nerdlyy_connect_memberships m where m.channel_id=p_channel_id and m.user_id<>v_user
   and not private.nerdlyy_connect_users_blocked(m.user_id,v_user);
 return jsonb_build_object('shareId',v_share_id,'messageId',v_message_id,'duplicate',false);
end;
$function$;
revoke all on function public.share_nerdlyy_achievement(text,uuid,uuid) from public,anon;
grant execute on function public.share_nerdlyy_achievement(text,uuid,uuid) to authenticated;

create or replace function public.list_nerdlyy_learning_xp_leaderboard()
returns jsonb language sql stable security definer set search_path = '' as $function$
  with ranked as (
    select row_number() over(order by g.xp_total desc,g.best_streak desc,coalesce(p.display_name,'Student') asc,g.user_id asc)::integer as rank,
      left(coalesce(nullif(btrim(p.display_name),''),nullif(btrim(u.raw_user_meta_data->>'full_name'),''),'Student'),40) as name,
      case when coalesce(p.avatar_url,'') like 'https://%' and length(p.avatar_url)<=900 then p.avatar_url else null end as avatar,
      g.xp_total,g.current_streak,g.best_streak,(g.user_id=auth.uid()) as is_me
    from public.nerdlyy_gamification_profiles g
    join public.nerdlyy_profiles p on p.user_id=g.user_id
    join auth.users u on u.id=g.user_id
    where p.leaderboard_opt_in=true and u.deleted_at is null and u.email_confirmed_at is not null
      and g.xp_total>0
  ), limited as (select * from ranked where rank<=300)
  select jsonb_build_object('ok',true,'updatedAt',now(),'totalActive',(select count(*) from ranked),
    'leaders',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'name',name,'avatar',avatar,
      'xp',xp_total,'currentStreak',current_streak,'bestStreak',best_streak,'isMe',is_me) order by rank) from limited),'[]'::jsonb),
    'me',(select jsonb_build_object('rank',rank,'name',name,'avatar',avatar,'xp',xp_total,
      'currentStreak',current_streak,'bestStreak',best_streak,'isMe',true) from ranked where is_me))
$function$;
revoke all on function public.list_nerdlyy_learning_xp_leaderboard() from public;
grant execute on function public.list_nerdlyy_learning_xp_leaderboard() to anon,authenticated;

-- Read-only reporting view for each learner; all source tables have strict owner RLS.
create or replace function public.get_nerdlyy_learning_summary()
returns jsonb language plpgsql stable security definer set search_path = '' as $function$
declare v_user uuid:=auth.uid(); v_timezone text:='UTC'; v_result jsonb;
begin
 if v_user is null then raise exception 'authenticated learner required' using errcode='42501'; end if;
 select timezone into v_timezone from public.nerdlyy_learning_settings where user_id=v_user;
 v_timezone:=coalesce(v_timezone,'UTC');
 select jsonb_build_object(
  'gamification',(select jsonb_build_object('xp',xp_total,'currentStreak',current_streak,'bestStreak',best_streak,'lastLearningDay',last_learning_day)
    from public.nerdlyy_gamification_profiles where user_id=v_user),
  'lessonsCompleted',(select count(*) from public.nerdlyy_learning_events where user_id=v_user and event_type='lesson_completed'),
  'completedLessons',(select coalesce(jsonb_agg(jsonb_build_object('subject',subject_slug,'topicId',topic_id)),'[]'::jsonb)
    from public.nerdlyy_learning_events where user_id=v_user and event_type='lesson_completed'),
  'labsCompleted',(select count(*) from public.nerdlyy_learning_events where user_id=v_user and event_type='lab_completed'),
  'testsCompleted',(select count(*) from public.nerdlyy_learning_events where user_id=v_user and event_type='test_completed'),
  'mastery',(select coalesce(jsonb_agg(jsonb_build_object('subject',subject_slug,'topicId',topic_id,'topicName',topic_name,
    'mastery',mastery,'confidence',confidence,'level',level,'evidenceCount',evidence_count,'nextReviewAt',next_review_at)
    order by mastery asc,topic_name),'[]'::jsonb) from public.nerdlyy_mastery_profiles where user_id=v_user),
  'achievements',(select coalesce(jsonb_agg(jsonb_build_object('key',a.achievement_key,'name',d.name,'description',d.description,
    'category',d.category,'awardedAt',a.awarded_at) order by a.awarded_at desc),'[]'::jsonb)
    from public.nerdlyy_user_achievements a join public.nerdlyy_achievement_definitions d using(achievement_key) where a.user_id=v_user),
  'weeklyActivity',(select coalesce(jsonb_agg(jsonb_build_object('day',day_key,'count',activity_count) order by day_key),'[]'::jsonb)
    from (select (occurred_at at time zone v_timezone)::date as day_key,count(*)::integer as activity_count
      from public.nerdlyy_learning_events where user_id=v_user
       and occurred_at>=(((now() at time zone v_timezone)::date - 6)::timestamp at time zone v_timezone)
       and event_type in ('lesson_completed','lab_completed','test_completed','topic_mastered','chapter_completed','practice_completed','classroom_study')
      group by 1) days),
  'recentXp',(select coalesce(jsonb_agg(jsonb_build_object('amount',amount,'reason',reason,'createdAt',created_at) order by created_at desc),'[]'::jsonb)
    from (select amount,reason,created_at from public.nerdlyy_xp_transactions where user_id=v_user order by created_at desc limit 10) recent),
  'generatedAt',now()
 ) into v_result;
 return v_result;
end;
$function$;
revoke all on function public.get_nerdlyy_learning_summary() from public,anon;
grant execute on function public.get_nerdlyy_learning_summary() to authenticated;
