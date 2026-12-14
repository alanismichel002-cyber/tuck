-- Make yourself Tuck's super admin (run once, by hand, in Supabase > SQL Editor).
-- Only the super admin can open the Agents page, chat with agents and approve code changes.

-- Step 1: find your account. Sign in to the live site once first so your profile exists.
select u.id, u.email, p.role
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at desc;

-- Step 2: replace the email below with yours, select ONLY these lines, and run them.
-- insert into public.profiles (id, role)
-- select id, 'super_admin' from auth.users where email = 'you@example.com'
-- on conflict (id) do update set role = 'super_admin';

-- To remove the role later:
-- update public.profiles set role = 'user' where id = (select id from auth.users where email = 'you@example.com');
