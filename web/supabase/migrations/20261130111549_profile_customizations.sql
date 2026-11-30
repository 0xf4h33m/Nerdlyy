alter table public.nerdlyy_profiles
  add column if not exists bio text not null default '' check (char_length(bio) <= 180),
  add column if not exists interests text[] not null default '{}'::text[],
  add column if not exists accent_color text not null default 'blue'
    check (accent_color in ('blue', 'orange', 'violet', 'mint', 'rose')),
  add column if not exists profile_style text not null default 'aurora'
    check (profile_style in ('aurora', 'midnight', 'minimal')),
  add column if not exists avatar_shape text not null default 'rounded'
    check (avatar_shape in ('rounded', 'circle', 'square'));

alter table public.nerdlyy_profiles
  add constraint nerdlyy_profiles_interests_limit
  check (cardinality(interests) <= 8);
