-- Keep the leaderboard response compatible with the frontend LeaderboardEntry
-- contract by including xp: 0 while XP scoring remains inactive.
-- Assessment eligibility remains limited to submitted server-graded tests.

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
  with assessment_totals as (
    select
      ts.user_id,
      count(*) filter (where subjects.slug = 'physics')::integer as physics_tests,
      count(*) filter (where subjects.slug = 'mathematics')::integer as math_tests,
      count(*) filter (where subjects.slug = 'computer-science')::integer as cs_tests,
      coalesce(sum(ts.score) filter (where subjects.slug = 'physics'), 0)::numeric as physics_points,
      coalesce(sum(ts.max_score) filter (where subjects.slug = 'physics'), 0)::numeric as physics_max_points,
      coalesce(sum(ts.score) filter (where subjects.slug = 'mathematics'), 0)::numeric as math_points,
      coalesce(sum(ts.max_score) filter (where subjects.slug = 'mathematics'), 0)::numeric as math_max_points,
      coalesce(sum(ts.score) filter (where subjects.slug = 'computer-science'), 0)::numeric as cs_points,
      coalesce(sum(ts.max_score) filter (where subjects.slug = 'computer-science'), 0)::numeric as cs_max_points,
      coalesce(sum(ts.score), 0)::numeric as total_points,
      coalesce(sum(ts.max_score), 0)::numeric as total_max_points,
      count(*)::integer as total_tests
    from public.nerdlyy_test_sessions as ts
    join public.nerdlyy_test_subjects as subjects on subjects.id = ts.subject_id
    where ts.mode in ('verified', 'quick')
      and ts.status = 'submitted'
      and ts.submitted_at is not null
      and ts.score is not null
      and ts.max_score > 0
      and ts.score between 0 and ts.max_score
      and subjects.slug in ('physics', 'mathematics', 'computer-science')
    group by ts.user_id
  ),
  eligible as (
    select
      p.user_id,
      left(coalesce(nullif(btrim(p.display_name), ''),
        nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
        nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
        'Student'), 40) as name,
      case
        when length(coalesce(p.avatar_url, u.raw_user_meta_data ->> 'avatar_url',
          u.raw_user_meta_data ->> 'picture', '')) <= 900
          and coalesce(p.avatar_url, u.raw_user_meta_data ->> 'avatar_url',
            u.raw_user_meta_data ->> 'picture', '') like 'https://%'
        then coalesce(p.avatar_url, u.raw_user_meta_data ->> 'avatar_url',
          u.raw_user_meta_data ->> 'picture')
        else null
      end as avatar,
      totals.physics_tests, totals.math_tests, totals.cs_tests, totals.total_tests,
      case when totals.physics_max_points > 0 then round(totals.physics_points / totals.physics_max_points * 100)::integer else 0 end as physics_score,
      case when totals.math_max_points > 0 then round(totals.math_points / totals.math_max_points * 100)::integer else 0 end as math_score,
      case when totals.cs_max_points > 0 then round(totals.cs_points / totals.cs_max_points * 100)::integer else 0 end as cs_score,
      case when totals.total_max_points > 0 then round(totals.total_points / totals.total_max_points * 100)::integer else 0 end as total_score
    from public.nerdlyy_profiles as p
    join auth.users as u on u.id = p.user_id
    join assessment_totals as totals on totals.user_id = p.user_id
    where p.leaderboard_opt_in = true
      and u.deleted_at is null
      and u.email_confirmed_at is not null
  ),
  ranked as (
    select
      row_number() over (order by e.total_score desc, e.total_tests desc, e.name asc, e.user_id asc)::integer as rank,
      row_number() over (order by e.physics_score desc, e.physics_tests desc, e.name asc, e.user_id asc)::integer as physics_rank,
      row_number() over (order by e.math_score desc, e.math_tests desc, e.name asc, e.user_id asc)::integer as math_rank,
      row_number() over (order by e.cs_score desc, e.cs_tests desc, e.name asc, e.user_id asc)::integer as cs_rank,
      e.*,
      (e.user_id = v_user_id) as is_me
    from eligible as e
  ),
  limited as (select * from ranked where rank <= 300),
  limited_physics as (select * from ranked where physics_rank <= 300 and physics_tests > 0),
  limited_math as (select * from ranked where math_rank <= 300 and math_tests > 0),
  limited_cs as (select * from ranked where cs_rank <= 300 and cs_tests > 0)
  select jsonb_build_object(
    'ok', true,
    'updatedAt', to_jsonb(now()),
    'optinSupported', true,
    'xpActive', false,
    'totalActive', (select count(*) from ranked),
    'myOptIn', coalesce((select p.leaderboard_opt_in from public.nerdlyy_profiles as p where p.user_id = v_user_id), false),
    'signedIn', (v_user_id is not null),
    'leaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.rank, 'physicsRank', l.physics_rank, 'mathRank', l.math_rank, 'csRank', l.cs_rank,
        'name', l.name, 'avatar', l.avatar,
        'physicsTests', l.physics_tests, 'mathTests', l.math_tests, 'csTests', l.cs_tests, 'totalTests', l.total_tests,
        'physicsScore', l.physics_score, 'mathScore', l.math_score, 'csScore', l.cs_score,
        'score', l.total_score, 'averageScore', l.total_score,
        'physicsLessons', l.physics_tests, 'mathLessons', l.math_tests, 'csLessons', l.cs_tests,
        'labs', 0, 'csSolved', 0, 'physicsXp', 0, 'mathXp', 0, 'csXp', 0, 'xp', 0, 'isMe', l.is_me
      ) order by l.rank) from limited as l
    ), '[]'::jsonb),
    'physicsLeaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.physics_rank, 'physicsRank', l.physics_rank, 'mathRank', l.math_rank, 'csRank', l.cs_rank,
        'name', l.name, 'avatar', l.avatar,
        'physicsTests', l.physics_tests, 'mathTests', l.math_tests, 'csTests', l.cs_tests, 'totalTests', l.total_tests,
        'physicsScore', l.physics_score, 'mathScore', l.math_score, 'csScore', l.cs_score,
        'score', l.physics_score, 'averageScore', l.physics_score,
        'physicsLessons', l.physics_tests, 'mathLessons', l.math_tests, 'csLessons', l.cs_tests,
        'labs', 0, 'csSolved', 0, 'physicsXp', 0, 'mathXp', 0, 'csXp', 0, 'xp', 0, 'isMe', l.is_me
      ) order by l.physics_rank) from limited_physics as l
    ), '[]'::jsonb),
    'mathLeaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.math_rank, 'physicsRank', l.physics_rank, 'mathRank', l.math_rank, 'csRank', l.cs_rank,
        'name', l.name, 'avatar', l.avatar,
        'physicsTests', l.physics_tests, 'mathTests', l.math_tests, 'csTests', l.cs_tests, 'totalTests', l.total_tests,
        'physicsScore', l.physics_score, 'mathScore', l.math_score, 'csScore', l.cs_score,
        'score', l.math_score, 'averageScore', l.math_score,
        'physicsLessons', l.physics_tests, 'mathLessons', l.math_tests, 'csLessons', l.cs_tests,
        'labs', 0, 'csSolved', 0, 'physicsXp', 0, 'mathXp', 0, 'csXp', 0, 'xp', 0, 'isMe', l.is_me
      ) order by l.math_rank) from limited_math as l
    ), '[]'::jsonb),
    'csLeaders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', l.cs_rank, 'physicsRank', l.physics_rank, 'mathRank', l.math_rank, 'csRank', l.cs_rank,
        'name', l.name, 'avatar', l.avatar,
        'physicsTests', l.physics_tests, 'mathTests', l.math_tests, 'csTests', l.cs_tests, 'totalTests', l.total_tests,
        'physicsScore', l.physics_score, 'mathScore', l.math_score, 'csScore', l.cs_score,
        'score', l.cs_score, 'averageScore', l.cs_score,
        'physicsLessons', l.physics_tests, 'mathLessons', l.math_tests, 'csLessons', l.cs_tests,
        'labs', 0, 'csSolved', 0, 'physicsXp', 0, 'mathXp', 0, 'csXp', 0, 'xp', 0, 'isMe', l.is_me
      ) order by l.cs_rank) from limited_cs as l
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object(
        'rank', l.rank, 'physicsRank', l.physics_rank, 'mathRank', l.math_rank, 'csRank', l.cs_rank,
        'name', l.name, 'avatar', l.avatar,
        'physicsTests', l.physics_tests, 'mathTests', l.math_tests, 'csTests', l.cs_tests, 'totalTests', l.total_tests,
        'physicsScore', l.physics_score, 'mathScore', l.math_score, 'csScore', l.cs_score,
        'score', l.total_score, 'averageScore', l.total_score,
        'physicsLessons', l.physics_tests, 'mathLessons', l.math_tests, 'csLessons', l.cs_tests,
        'labs', 0, 'csSolved', 0, 'physicsXp', 0, 'mathXp', 0, 'csXp', 0, 'xp', 0, 'isMe', true
      ) from ranked as l where l.user_id = v_user_id
    )
  ) into v_result;
  return v_result;
end;
$function$;

revoke all on function public.list_nerdlyy_subject_leaderboard() from public;
grant execute on function public.list_nerdlyy_subject_leaderboard() to anon, authenticated;