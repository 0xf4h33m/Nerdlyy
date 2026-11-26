-- Offline-first progress sync for the imported Physics and Computer Science tracks.
-- The browser's local progress document remains authoritative while offline.
-- This table stores one merged, private document per authenticated learner.

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

create or replace function app_private.merge_subject_progress(
  p_current jsonb,
  p_incoming jsonb
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_key text;
  v_old jsonb;
  v_new jsonb;
  v_merged jsonb;
  v_array_limit integer;
begin
  if p_current is null or jsonb_typeof(p_current) <> 'object' then
    p_current := '{}'::jsonb;
  end if;
  if p_incoming is null or jsonb_typeof(p_incoming) <> 'object' then
    return p_current;
  end if;

  v_result := p_current;

  for v_key, v_new in
    select key, value from jsonb_each(p_incoming)
  loop
    v_old := p_current -> v_key;

    if v_old is null then
      v_merged := v_new;
    elsif jsonb_typeof(v_old) = 'object' and jsonb_typeof(v_new) = 'object' then
      v_merged := app_private.merge_subject_progress(v_old, v_new);
    elsif jsonb_typeof(v_old) = 'array' and jsonb_typeof(v_new) = 'array' then
      v_array_limit := case v_key
        when 'xpLog' then 120
        when 'quizHistory' then 500
        when 'csQuizHistory' then 500
        when 'examHistory' then 100
        else null
      end;

      select coalesce(
        jsonb_agg(items.value order by items.sort_at, items.value::text),
        '[]'::jsonb
      )
      into v_merged
      from (
        select
          all_values.value,
          max(
            case
              when all_values.value ->> 'at' ~ '^[0-9]+$'
                then (all_values.value ->> 'at')::numeric
              else 0
            end
          ) as sort_at
        from (
          select jsonb_array_elements(v_old) as value
          union all
          select jsonb_array_elements(v_new) as value
        ) as all_values
        group by all_values.value
        order by sort_at desc, all_values.value::text desc
        limit v_array_limit
      ) as items;
    elsif jsonb_typeof(v_old) = 'number' and jsonb_typeof(v_new) = 'number' then
      v_merged := to_jsonb(greatest((v_old #>> '{}')::numeric, (v_new #>> '{}')::numeric));
    elsif jsonb_typeof(v_old) = 'boolean' and jsonb_typeof(v_new) = 'boolean' then
      v_merged := to_jsonb((v_old #>> '{}')::boolean or (v_new #>> '{}')::boolean);
    else
      v_merged := v_new;
    end if;

    v_result := v_result || jsonb_build_object(v_key, v_merged);
  end loop;

  return v_result;
end;
$function$;

create table if not exists public.nerdlyy_subject_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.nerdlyy_subject_progress enable row level security;
revoke all on public.nerdlyy_subject_progress from public, anon, authenticated;
grant select on public.nerdlyy_subject_progress to authenticated;

drop policy if exists "Learners read their subject progress" on public.nerdlyy_subject_progress;
create policy "Learners read their subject progress"
  on public.nerdlyy_subject_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.save_nerdlyy_subject_progress(p_progress jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_progress jsonb;
begin
  if v_user_id is null then
    raise exception 'authenticated learner required' using errcode = '42501';
  end if;

  if p_progress is null
    or jsonb_typeof(p_progress) <> 'object'
    or octet_length(p_progress::text) > 1048576 then
    raise exception 'invalid subject progress document' using errcode = '22023';
  end if;

  insert into public.nerdlyy_subject_progress as stored (user_id, progress, updated_at)
  values (v_user_id, p_progress, now())
  on conflict (user_id) do update set
    progress = app_private.merge_subject_progress(stored.progress, excluded.progress),
    updated_at = now()
  returning progress into v_progress;

  if octet_length(v_progress::text) > 1048576 then
    raise exception 'merged subject progress document exceeds size limit' using errcode = '22023';
  end if;

  return v_progress;
end;
$function$;

revoke all on function public.save_nerdlyy_subject_progress(jsonb) from public, anon;
grant execute on function public.save_nerdlyy_subject_progress(jsonb) to authenticated;

create or replace function public.delete_nerdlyy_subject_progress()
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

  delete from public.nerdlyy_subject_progress where user_id = v_user_id;
  return true;
end;
$function$;

revoke all on function public.delete_nerdlyy_subject_progress() from public, anon;
grant execute on function public.delete_nerdlyy_subject_progress() to authenticated;
