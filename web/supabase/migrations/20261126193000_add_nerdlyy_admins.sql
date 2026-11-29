insert into public.nerdlyy_admin_allowlist (email)
values
  ('fah33m9xx@gmail.com'),
  ('0xf4h33m@gmail.com')
on conflict (email) do nothing;
