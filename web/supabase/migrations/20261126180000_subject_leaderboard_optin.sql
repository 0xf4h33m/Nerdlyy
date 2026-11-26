-- Consent-first public ranking for the imported Physics + Computer Science tracks.
-- A learner is excluded until they explicitly enable leaderboard_opt_in.
-- The function returns display name/avatar and aggregate scores only; never email,
-- user IDs, notes, bookmarks or raw progress documents.

alter table public.nerdlyy_profiles
  add column if not exists leaderboard_opt_in boolean not null default false;

create or replace function public.set_nerdlyy_leaderboard_opt_in(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;
  if p_enabled is null then
    raise exception 'leaderboard choice must be true or false' using errcode = '22023';
  end if;

  insert into public.nerdlyy_profiles (user_id, leaderboard_opt_in, updated_at)
  values (v_user_id, p_enabled, now())
  on conflict (user_id) do update
    set leaderboard_opt_in = excluded.leaderboard_opt_in,
        updated_at = now();

  return p_enabled;
end;
$function$;

create or replace function public.list_nerdlyy_subject_leaderboard()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  with eligible as (
    select
      p.user_id,
      left(
        coalesce(
          nullif(btrim(p.display_name), ''),
          nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
          nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
          'Student'
        ),
        40
      ) as name,
      case
        when length(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '')) <= 500
          and coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '') like 'https://%'
        then coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
        else null
      end as avatar,
      sp.progress
    from public.nerdlyy_profiles as p
    join public.nerdlyy_subject_progress as sp on sp.user_id = p.user_id
    join auth.users as u on u.id = p.user_id
    where p.leaderboard_opt_in = true
      and jsonb_typeof(sp.progress) = 'object'
  ),
  counts as (
    select
      e.user_id,
      e.name,
      e.avatar,
      (
        select count(*)::integer
        from jsonb_each(
          case when jsonb_typeof(e.progress -> 'csChallenges') = 'object'
            then e.progress -> 'csChallenges' else '{}'::jsonb end
        ) as challenge(key, value)
        where challenge.value ->> 'solved' = 'true'
      ) as cs_solved,
      (
        select count(*)::integer
        from jsonb_each(
          case when jsonb_typeof(e.progress -> 'labsCompleted') = 'object'
            then e.progress -> 'labsCompleted' else '{}'::jsonb end
        ) as lab(key, value)
      ) as labs,
      (
        select count(*)::integer
        from jsonb_each(
          case when jsonb_typeof(e.progress -> 'topicsRead') = 'object'
            then e.progress -> 'topicsRead' else '{}'::jsonb end
        ) as physics_lesson(key, value)
      ) as physics_lessons,
      (
        select count(*)::integer
        from jsonb_each(
          case when jsonb_typeof(e.progress -> 'csTopicsRead') = 'object'
            then e.progress -> 'csTopicsRead' else '{}'::jsonb end
        ) as cs_lesson(key, value)
      ) as cs_lessons,
      case
        when e.progress ->> 'xp' ~ '^-?[0-9]+$'
          then greatest(-2147483648, least(2147483647, (e.progress ->> 'xp')::numeric))::integer
        else 0
      end as recorded_xp
    from eligible as e
  ),
  scored as (
    select
      c.*,
      (c.labs * 2 + c.physics_lessons) as physics_score,
      (c.cs_solved * 3 + c.cs_lessons) as cs_score,
      (c.labs * 2 + c.physics_lessons + c.cs_solved * 3 + c.cs_lessons) as total_score
    from counts as c
    where c.cs_solved + c.labs + c.physics_lessons + c.cs_lessons > 0
  ),
  ranked as (
    select
      row_number() over (order by s.total_score desc, s.name asc, s.user_id asc)::integer as rank,
      row_number() over (order by s.physics_score desc, s.total_score desc, s.name asc, s.user_id asc)::integer as physics_rank,
      row_number() over (order by s.cs_score desc, s.total_score desc, s.name asc, s.user_id asc)::integer as cs_rank,
      s.user_id,
      s.name,
      s.avatar,
      s.cs_solved,
      s.labs,
      s.physics_lessons,
      s.cs_lessons,
      s.physics_score,
      s.cs_score,
      s.total_score,
      s.recorded_xp,
      (s.user_id = v_user_id) as is_me
    from scored as s
  ),
  limited as (
    select * from ranked where rank <= 300
  ),
  limited_physics as (
    select * from ranked where physics_rank <= 300
  ),
  limited_cs as (
    select * from ranked where cs_rank <= 300
  )
  select jsonb_build_object(
    'ok', true,
    'updatedAt', to_jsonb(now()),
    'optinSupported', true,
    'xpActive', false,
    'totalActive', (select count(*) from ranked),
    'myOptIn', coalesce((
      select p.leaderboard_opt_in
      from public.nerdlyy_profiles as p
      where p.user_id = v_user_id
    ), false),
    'signedIn', (v_user_id is not null),
    'leaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.rank,
        'physicsRank', l.physics_rank,
        'csRank', l.cs_rank,
        'name', l.name,
        'avatar', l.avatar,
        'csSolved', l.cs_solved,
        'labs', l.labs,
        'physicsLessons', l.physics_lessons,
        'csLessons', l.cs_lessons,
        'physicsScore', l.physics_score,
        'csScore', l.cs_score,
        'score', l.total_score,
        'physicsXp', 0,
        'csXp', 0,
        'xp', l.recorded_xp,
        'isMe', l.is_me
      ) order by l.rank)
      from limited as l
    ), '[]'::jsonb),
    'physicsLeaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.physics_rank,
        'physicsRank', l.physics_rank,
        'csRank', l.cs_rank,
        'name', l.name,
        'avatar', l.avatar,
        'csSolved', l.cs_solved,
        'labs', l.labs,
        'physicsLessons', l.physics_lessons,
        'csLessons', l.cs_lessons,
        'physicsScore', l.physics_score,
        'csScore', l.cs_score,
        'score', l.total_score,
        'physicsXp', 0,
        'csXp', 0,
        'xp', l.recorded_xp,
        'isMe', (l.user_id = v_user_id)
      ) order by l.physics_rank)
      from limited_physics as l
    ), '[]'::jsonb),
    'csLeaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.cs_rank,
        'physicsRank', l.physics_rank,
        'csRank', l.cs_rank,
        'name', l.name,
        'avatar', l.avatar,
        'csSolved', l.cs_solved,
        'labs', l.labs,
        'physicsLessons', l.physics_lessons,
        'csLessons', l.cs_lessons,
        'physicsScore', l.physics_score,
        'csScore', l.cs_score,
        'score', l.total_score,
        'physicsXp', 0,
        'csXp', 0,
        'xp', l.recorded_xp,
        'isMe', (l.user_id = v_user_id)
      ) order by l.cs_rank)
      from limited_cs as l
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object(
        'rank', l.rank,
        'physicsRank', l.physics_rank,
        'csRank', l.cs_rank,
        'name', l.name,
        'avatar', l.avatar,
        'csSolved', l.cs_solved,
        'labs', l.labs,
        'physicsLessons', l.physics_lessons,
        'csLessons', l.cs_lessons,
        'physicsScore', l.physics_score,
        'csScore', l.cs_score,
        'score', l.total_score,
        'physicsXp', 0,
        'csXp', 0,
        'xp', l.recorded_xp,
        'isMe', true
      )
      from ranked as l
      where l.user_id = v_user_id
    )
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function public.set_nerdlyy_leaderboard_opt_in(boolean) from public, anon;
grant execute on function public.set_nerdlyy_leaderboard_opt_in(boolean) to authenticated;

revoke all on function public.list_nerdlyy_subject_leaderboard() from public;
grant execute on function public.list_nerdlyy_subject_leaderboard() to anon, authenticated;
