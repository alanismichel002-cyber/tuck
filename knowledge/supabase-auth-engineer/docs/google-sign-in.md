# Sign in with Google

Source: https://supabase.com/docs/guides/auth/social-login/auth-google
Notes written: 2026-12-14

- Create a Google OAuth client (Web application). Authorized redirect URI = the Callback URL shown in Supabase > Authentication > Sign In / Providers > Google (`https://<project>.supabase.co/auth/v1/callback`).
- Paste Client ID and Client secret into Supabase; the secret never goes in code.
- Browser: `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`. `redirectTo` must match an entry in Authentication > URL Configuration > Redirect URLs.
- While the Google app is in Testing, only listed test users can sign in.
- Google profile data arrives in `user.user_metadata` (`full_name`, `avatar_url`).
