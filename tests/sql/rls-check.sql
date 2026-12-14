-- Row level security and role checks. Run after supabase-stub.sql and both migrations.
-- Every line starting with PASS must print; any ERROR other than the expected ones is a failure.
\set ON_ERROR_STOP 0
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','maya@gmail.com','{"full_name":"Maya Lopez","avatar_url":"https://lh3.googleusercontent.com/a/x"}'),
 ('22222222-2222-2222-2222-222222222222','sam@example.com','{}') on conflict do nothing;
select 'PASS trigger created a Google profile with role user' from public.profiles where full_name = 'Maya Lopez' and role = 'user';

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set request.jwt.claim.role = 'authenticated';
insert into public.profiles (id, full_name, username, updated_at) values ('11111111-1111-1111-1111-111111111111','Maya L','maya_l', now())
  on conflict (id) do update set id = excluded.id, full_name = excluded.full_name, username = excluded.username, updated_at = excluded.updated_at;
select 'PASS user can upsert own profile' from public.profiles where username = 'maya_l';
select 'PASS user sees only own profile' where (select count(*) from public.profiles) = 1;
\echo 'EXPECT ERROR (permission denied): user changes own role'
update public.profiles set role = 'super_admin';
\echo 'EXPECT ERROR (permission denied): user inserts a role'
insert into public.profiles (id, role) values ('11111111-1111-1111-1111-111111111111','super_admin') on conflict (id) do update set role = 'super_admin';
with u as (update public.profiles set full_name = 'x' where id = '22222222-2222-2222-2222-222222222222' returning 1)
select 'PASS cannot edit another profile' where (select count(*) from u) = 0;
\echo 'EXPECT ERROR (row-level security): user saves a budget for someone else'
insert into public.budgets (user_id, data) values ('22222222-2222-2222-2222-222222222222','{}');
insert into public.budgets (user_id, data) values ('11111111-1111-1111-1111-111111111111','{"balanceCents":500}') on conflict (user_id) do update set data = excluded.data;
select 'PASS own budget saved' from public.budgets where data->>'balanceCents' = '500';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'PASS other users cannot see it' where (select count(*) from public.budgets) = 0;
reset role;
insert into public.profiles (id, role) select id, 'super_admin' from auth.users where email = 'maya@gmail.com' on conflict (id) do update set role = 'super_admin';
select 'PASS SQL editor can promote the super admin' from public.profiles where role = 'super_admin';
