// Browser check (QA): real Chromium against a local server that serves public/
// and runs the REAL function handlers with fake Supabase, GitHub and Claude.
// Run: npm run check:browser   (screenshots go to tests/screenshots/)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createAgentsHandler } from '../netlify/functions/agents.mjs';
import { createChatHandler } from '../netlify/functions/agent-chat.mjs';
import { createApproveHandler } from '../netlify/functions/agent-approve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const shots = path.join(root, 'tests/screenshots');
fs.mkdirSync(shots, { recursive: true });
const nager = fs.readFileSync(path.join(root, 'tests/fixtures/nager-us-2026.json'), 'utf8');

// ---------- fake services behind the real handlers ----------
const env = { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake', ANTHROPIC_API_KEY: 'k', GITHUB_TOKEN: 'g', GITHUB_REPO: 'owner/tuck' };
const repoFiles = { 'public/plan.html': fs.readFileSync(path.join(pub, 'plan.html'), 'utf8') };
const commits = [];
const sha = (s) => 'sha' + s.length;
const fakeFetch = async (url, init = {}) => {
  url = String(url);
  const tokenRole = (init.headers?.authorization || '').includes('ADMIN') ? 'super_admin' : 'user';
  if (url.endsWith('/auth/v1/user')) return Response.json({ id: 'u1', email: 'owner@example.com' });
  if (url.includes('/rest/v1/profiles')) return Response.json([{ role: tokenRole }]);
  const m = url.replace('https://api.github.com/repos/owner/tuck', '');
  const method = init.method || 'GET';
  if (m.startsWith('/contents/')) {
    const p = decodeURIComponent(m.slice(10).split('?')[0]);
    return p in repoFiles ? Response.json({ type: 'file', sha: sha(repoFiles[p]), content: Buffer.from(repoFiles[p]).toString('base64') }) : new Response('', { status: 404 });
  }
  if (m.startsWith('/git/trees/')) return Response.json({ tree: Object.keys(repoFiles).map((p) => ({ path: p, type: 'blob' })) });
  if (m.startsWith('/git/ref/')) return Response.json({ object: { sha: 'c0' } });
  if (m.startsWith('/git/commits/')) return Response.json({ tree: { sha: 't0' } });
  if (method === 'POST' && m === '/git/trees') { fakeFetch.tree = JSON.parse(init.body); return Response.json({ sha: 't1' }); }
  if (method === 'POST' && m === '/git/commits') { commits.push(JSON.parse(init.body).message); return Response.json({ sha: 'c1', html_url: 'https://github.com/owner/tuck/commit/c1' }); }
  if (method === 'PATCH') { for (const e of fakeFetch.tree.tree) repoFiles[e.path] = e.content; return Response.json({}); }
  return new Response('?', { status: 500 });
};
const client = {
  messages: { create: async () => reply() },
  beta: { messages: { create: async () => reply() } }
};
let step = 0;
function reply() {
  step++;
  if (step % 2 === 1) return { stop_reason: 'tool_use', content: [{ type: 'text', text: 'Reading the Plan page first.' }, { type: 'tool_use', id: 't' + step, name: 'read_file', input: { path: 'public/plan.html' } }] };
  return { stop_reason: 'tool_use', content: [{ type: 'text', text: '**What I changed**\n- The heading now says `Your Payday Plan for this week`.\n- Check the Plan page after deploy.\n\n<img src=x onerror="window.__xss=1">' },
    { type: 'tool_use', id: 't' + step, name: 'propose_changes', input: { summary: 'Rename the Plan page heading', files: [{ path: 'public/plan.html', edits: [{ old_str: '<h1>Your Payday Plan</h1>', new_str: '<h1>Your Payday Plan for this week</h1>' }] }] } }] };
}
const mem = new Map();
const store = { get: async (k) => mem.get(k), set: async (k, v) => mem.set(k, v) };
const handlers = {
  '/api/agents': createAgentsHandler({ env, fetch: fakeFetch }),
  '/api/agent-chat': createChatHandler({ env, fetch: fakeFetch, client, store }),
  '/api/agent-approve': createApproveHandler({ env, fetch: fakeFetch })
};

// ---------- local server ----------
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (handlers[u.pathname]) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await handlers[u.pathname](new Request(u.href, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(r.status, { 'content-type': 'application/json' });
    return res.end(await r.text());
  }
  let p = path.join(pub, decodeURIComponent(u.pathname));
  if (!p.startsWith(pub)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

// Fake supabase-js for the browser: who is signed in is set per test.
const SUPA_STUB = `
window.supabase = { createClient: function () {
  var who = window.__who || null;
  var session = who ? { user: { id: 'u1', email: 'owner@example.com', user_metadata: {} }, access_token: who === 'admin' ? 'ADMIN.token.value' : 'USER.token.value' } : null;
  window.__calls = window.__calls || [];
  function q(table) { var o = {
    select: function () { return o; }, eq: function () { return o; },
    maybeSingle: async function () {
      if (table === 'profiles') return { data: who ? { role: who === 'admin' ? 'super_admin' : 'user', full_name: 'Maya' } : null, error: null };
      if (table === 'budgets') return { data: window.__budget ? { data: window.__budget } : null, error: null };
      return { data: null, error: null }; },
    upsert: async function (row) { window.__calls.push([table, row]); if (table === 'budgets') window.__budget = row.data; return { error: null }; } }; return o; }
  return { from: q, auth: {
    getSession: async function () { return { data: { session: session } }; },
    onAuthStateChange: function () {}, signOut: async function () {},
    signInWithOAuth: async function (a) { window.__calls.push(['oauth', a]); return { error: null }; },
    resetPasswordForEmail: async function (e, o) { window.__calls.push(['reset', e, o]); return { error: null }; } } };
} };`;

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' - ' + detail : '')); };

const browser = await chromium.launch();
async function newPage(who, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', ...opts });
  await ctx.addInitScript((w) => { window.__who = w; }, who);
  await ctx.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ body: SUPA_STUB, contentType: 'text/javascript' }));
  await ctx.route('https://date.nager.at/**', (r) => r.fulfill({ body: nager, contentType: 'application/json' }));
  await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
  return page;
}
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

try {
  // 1. Home page on a phone
  let page = await newPage(null);
  await page.goto(base + '/');
  check('home loads with no errors', page.errors.length === 0, page.errors.join('; '));
  check('home has no sideways scroll at 390px', await noHScroll(page));
  check('Plan link visible in the phone nav', await page.locator('.nav-links a[href="/plan.html"]').isVisible());
  await page.screenshot({ path: path.join(shots, 'home-phone.png'), fullPage: true });

  // 2. Payday Plan: holiday-aware payday (Dec 25 -> Dec 24)
  await page.goto(base + '/plan.html');
  check('plan shows the empty state first', await page.locator('#empty').isVisible());
  await page.fill('#balance', '500');
  await page.fill('#paycheck', '1200');
  await page.selectOption('#frequency', 'biweekly');
  await page.fill('#payday', '2026-12-11');
  await page.selectOption('#tuck', '10');
  const bill = page.locator('#bills .row-item').first();
  await bill.locator('.b-name').fill('Phone'); await bill.locator('.b-amt').fill('60'); await bill.locator('.b-day').fill('20');
  await page.click('#add-bill');
  const bill2 = page.locator('#bills .row-item').nth(1);
  await bill2.locator('.b-name').fill('Rent'); await bill2.locator('.b-amt').fill('800'); await bill2.locator('.b-day').fill('1');
  const nest = page.locator('#nests .row-item').first();
  await nest.locator('.n-name').fill('Emergency fund'); await nest.locator('.n-saved').fill('340'); await nest.locator('.n-target').fill('1000');
  await page.click('#save');
  await page.waitForSelector('#results:not([hidden])');
  check('safe to spend is $44.00', (await page.textContent('#safe')) === '$44.00', await page.textContent('#safe'));
  const why = await page.textContent('#payday-why');
  check('payday moved for Christmas', /Christmas Day/.test(why) && /Thu, Dec 24/.test(why), why);
  check('payday line says 10 days', /in 10 days/.test(await page.textContent('#payday-line')));
  check('split shows rent in the next cycle', (await page.textContent('#split-bills')) === '$800.00');
  check('Bill Radar lists the phone bill', /Phone/.test(await page.textContent('#radar')));
  check('saved on this device when signed out', /this device/.test(await page.textContent('#form-msg')));
  check('plan has no sideways scroll at 390px', await noHScroll(page));
  check('plan no errors', page.errors.length === 0, page.errors.join('; '));
  await page.screenshot({ path: path.join(shots, 'plan-phone.png'), fullPage: true });
  await page.reload();
  await page.waitForSelector('#results:not([hidden])');
  check('plan survives a reload (localStorage)', (await page.textContent('#safe')) === '$44.00');
  await page.context().close();

  // 3. Signed-in plan saves to the account
  page = await newPage('user');
  await page.goto(base + '/plan.html');
  await page.click('#demo');
  await page.click('#save');
  await page.waitForSelector('#results:not([hidden])');
  const calls = await page.evaluate(() => window.__calls);
  check('signed-in plan upserts to budgets', calls.some((c) => c[0] === 'budgets' && c[1].user_id === 'u1'));
  check('nav shows My profile when signed in', (await page.textContent('#nav-account')) === 'My profile');
  check('Agents link hidden for regular users', await page.locator('#nav-agents').isHidden());
  await page.goto(base + '/agents.html');
  await page.waitForSelector('#gate-noaccess:not([hidden])');
  check('regular user sees No access on Agents', true);
  await page.context().close();

  // 4. Login: Google button + forgot password
  page = await newPage(null);
  await page.goto(base + '/login.html?next=/agents.html');
  await page.click('#google-btn');
  let c = await page.evaluate(() => window.__calls);
  check('Google sign-in calls signInWithOAuth', c.some((x) => x[0] === 'oauth' && x[1].provider === 'google' && x[1].options.redirectTo.endsWith('/agents.html')));
  await page.click('#forgot-btn');
  await page.fill('#email', 'maya@example.com');
  await page.click('#submit');
  await page.waitForTimeout(100);
  c = await page.evaluate(() => window.__calls);
  check('forgot password sends a reset link to reset.html', c.some((x) => x[0] === 'reset' && x[2].redirectTo.endsWith('/reset.html')));
  await page.goto(base + '/login.html?next=https://evil.example/x');
  await page.click('#google-btn');
  c = await page.evaluate(() => window.__calls);
  check('login ignores off-site next= links', c.at(-1)[1].options.redirectTo.endsWith('/profile.html'));
  await page.screenshot({ path: path.join(shots, 'login-phone.png'), fullPage: true });
  await page.context().close();

  // 5. Agents page as super admin: list, chat, diff, approve
  page = await newPage('admin', { viewport: { width: 1280, height: 900 } });
  await page.goto(base + '/agents.html');
  await page.waitForSelector('#console:not([hidden])');
  const cards = await page.locator('.agent-card').count();
  check('Agents page lists 14 agents', cards === 14, String(cards));
  check('Agents nav link visible for super admin', await page.locator('#nav-agents').isVisible());
  await page.locator('.agent-card', { hasText: 'Hazel' }).click();
  await page.fill('#prompt', 'Make the plan heading say this week');
  await page.click('#send');
  await page.waitForSelector('#proposal:not([hidden])');
  const diff = await page.textContent('#proposal-files');
  check('diff shows the removed and added line', diff.indexOf('-     <h1>Your Payday Plan</h1>') > -1 && diff.indexOf('-     <h1>Your Payday Plan</h1>') < diff.indexOf('+     <h1>') && diff.includes('+     <h1>Your Payday Plan for this week</h1>'), diff.slice(0, 300));
  check('agent reply rendered as text', /Check the Plan page after deploy/.test(await page.textContent('#messages')));
  check('agent Markdown shows bold, a list and code', (await page.locator('#messages .md .md-h', { hasText: 'What I changed' }).count()) === 1
    && (await page.locator('#messages .md li').count()) === 2 && (await page.locator('#messages .md code', { hasText: 'Your Payday Plan for this week' }).count()) === 1);
  check('HTML in agent replies stays text (no injection)', (await page.locator('#messages img').count()) === 0 && !(await page.evaluate(() => window.__xss))
    && /<img src=x/.test(await page.textContent('#messages')));
  await page.screenshot({ path: path.join(shots, 'agents-proposal.png'), fullPage: true });
  await page.click('#approve');
  await page.waitForSelector('#approve-msg:not([hidden])');
  check('Approve commits to GitHub', /Shipped/.test(await page.textContent('#approve-msg')) && commits.length === 1, commits[0]);
  check('commit changed the file', repoFiles['public/plan.html'].includes('for this week'));
  check('agents page no errors', page.errors.length === 0, page.errors.join('; '));
  await page.context().close();

  // 6. Offline: real service worker, then airplane mode.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  page = await ctx.newPage();
  await page.goto(base + '/plan.html');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0])).keys()).length >= 15, null, { timeout: 15000 });
  await ctx.setOffline(true);
  await page.goto(base + '/plan.html');
  check('Plan opens offline', (await page.textContent('h1')) === 'Your Payday Plan');
  await page.goto(base + '/how-it-works.html');
  check('How it works opens offline', /How Tuck works/.test(await page.textContent('h1')));
  await page.goto(base + '/agents.html');
  check('uncached page falls back to offline.html', /offline/i.test(await page.textContent('h1')));
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
process.exit(failed.length ? 1 : 0);
