# supabase-js auth calls

Source: https://supabase.com/docs/reference/javascript/auth-signup ; https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail
Notes written: 2026-12-14

- `supabase.auth.signUp({ email, password })`; with Confirm email on, no session is returned until the email is confirmed.
- `supabase.auth.signInWithPassword({ email, password })`.
- `supabase.auth.resetPasswordForEmail(email, { redirectTo })` sends a link; the redirect page receives a `PASSWORD_RECOVERY` event from `onAuthStateChange`, then calls `supabase.auth.updateUser({ password })`.
- `supabase.auth.getSession()` returns the stored session; `session.access_token` is the JWT to send to functions.
- `supabase.auth.signOut()`.
- The publishable key (`sb_publishable_...`) is safe in the browser; the secret key never is.
