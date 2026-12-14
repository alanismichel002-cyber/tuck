---
name: supabase-auth
description: How Tuck uses Supabase Auth (email, password reset, Google) and row level security for profiles and budgets. Use for login, roles or database access.
---

# Supabase auth

- Client: `supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)` from `public/config.js` and `public/app.js`.
- Email: `signUp`, `signInWithPassword`, `resetPasswordForEmail(email, { redirectTo: <site>/reset.html })`, then `updateUser({ password })` on reset.html after the `PASSWORD_RECOVERY` event.
- Google: `signInWithOAuth({ provider: 'google', options: { redirectTo: <site>/profile.html } })`. Google client secret lives only in Supabase.
- Tables (`supabase/migrations/`):
  - `profiles(id, full_name, username, savings_goal, bio, avatar_url, role, updated_at)`; role is `user` or `super_admin`.
  - `budgets(user_id, data jsonb, updated_at)`: the saved Payday Plan.
- RLS: each person selects, inserts and updates only rows where `auth.uid()` matches. Role is protected by column grants and a trigger.
- Server check (functions): `GET {SUPABASE_URL}/auth/v1/user` with `apikey` + `Authorization: Bearer <access token>`, then `GET /rest/v1/profiles?id=eq.<uid>&select=role` with the same headers.
- Redirect URLs in Supabase: `https://<site>.netlify.app/**` and `http://localhost:8888/**`.
