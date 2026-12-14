# Row level security

Source: https://supabase.com/docs/guides/database/postgres/row-level-security
Notes written: 2026-12-14

- Enable RLS on every table in an exposed schema; with RLS on and no policy, nothing is readable.
- `auth.uid()` returns the caller's user id from the JWT.
- `using (...)` filters existing rows (select, update, delete); `with check (...)` validates new rows (insert, update).
- Policies are per command; a table-level GRANT is still needed. Column-level GRANTs restrict which columns a role may insert or update.
- Security definer functions run with the owner's rights; set `search_path = ''`.
