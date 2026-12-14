-- Tuck: roles (one super admin) and saved Payday Plans.
-- Run AFTER 20261103000000_profiles.sql.
-- Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.

-- 1. Role on every profile. Everyone starts as 'user'.
alter table public.profiles add column if not exists role text not null default 'user';
do $$ begin
  alter table public.profiles add constraint profiles_role_check check (role in ('user', 'super_admin'));
exception when duplicate_object then null; end $$;

-- 2. People can never change their own role.
--    a) Column privileges: the browser roles may only write the profile fields, not role.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, full_name, username, savings_goal, bio, avatar_url, updated_at) on public.profiles to authenticated;
grant update (id, full_name, username, savings_goal, bio, avatar_url, updated_at) on public.profiles to authenticated;

--    b) Belt and braces: a trigger rejects any role change that does not come
--       from the SQL editor (postgres) or the service role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.role <> 'user'
     and coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'New profiles always start with role user';
  end if;
  if tg_op = 'UPDATE' and new.role is distinct from old.role
     and coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'You cannot change your own role';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before insert or update on public.profiles
  for each row execute function public.protect_profile_role();

-- 3. Saved Payday Plans: one row per user, only visible to that user.
create table if not exists public.budgets (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  constraint budgets_size check (octet_length(data::text) < 20000)
);
alter table public.budgets enable row level security;

drop policy if exists "Users read own budget" on public.budgets;
create policy "Users read own budget" on public.budgets
  for select using (auth.uid() = user_id);
drop policy if exists "Users insert own budget" on public.budgets;
create policy "Users insert own budget" on public.budgets
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own budget" on public.budgets;
create policy "Users update own budget" on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own budget" on public.budgets;
create policy "Users delete own budget" on public.budgets
  for delete using (auth.uid() = user_id);
