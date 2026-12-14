// Run: node knowledge/supabase-auth-engineer/examples/verify-user.mjs
// Shows the server-side check with a fake fetch (no network).
import { requireSuperAdmin } from '../../../netlify/functions/lib/auth.mjs';
const env = { SUPABASE_URL: 'https://demo.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo' };
const fakeFetch = async (url) => {
  if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1', email: 'owner@example.com' }), { status: 200 });
  if (url.includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ role: 'super_admin' }]), { status: 200 });
  return new Response('not found', { status: 404 });
};
const req = new Request('https://x/api/agents', { headers: { authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.demo.signature' } });
const r = await requireSuperAdmin(req, { env, fetch: fakeFetch });
console.log(r);
if (!r.ok) throw new Error('expected super admin');
