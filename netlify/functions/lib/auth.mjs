// Verify the caller's Supabase access token and require the super_admin role.
// Uses only the public Supabase URL + publishable key: row level security lets
// the caller read their own profile row with their own token.
import { json } from './http.mjs';

export async function requireSuperAdmin(req, { env, fetch = globalThis.fetch }) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { ok: false, response: json(500, { error: 'SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in Netlify.' }) };
  const auth = req.headers.get('authorization') || '';
  const m = /^Bearer\s+([A-Za-z0-9._~+/=-]{10,4096})$/.exec(auth);
  if (!m) return { ok: false, response: json(401, { error: 'Please sign in.' }) };
  const headers = { apikey: key, authorization: `Bearer ${m[1]}` };

  let userRes;
  try {
    userRes = await fetch(`${url}/auth/v1/user`, { headers });
  } catch {
    return { ok: false, response: json(502, { error: 'Could not reach Supabase.' }) };
  }
  if (userRes.status !== 200) return { ok: false, response: json(401, { error: 'Your session expired. Please sign in again.' }) };
  const user = await userRes.json();
  if (!user || typeof user.id !== 'string') return { ok: false, response: json(401, { error: 'Please sign in.' }) };

  const roleRes = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, { headers });
  if (roleRes.status !== 200) return { ok: false, response: json(403, { error: 'Could not check your role.' }) };
  const rows = await roleRes.json();
  const role = Array.isArray(rows) && rows[0] ? rows[0].role : 'user';
  if (role !== 'super_admin') {
    return { ok: false, response: json(403, { error: 'No access. Only the super admin can use the Agents page.', role }) };
  }
  return { ok: true, user: { id: user.id, email: user.email }, role };
}
