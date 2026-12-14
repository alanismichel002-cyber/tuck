import test from 'node:test';
import assert from 'node:assert/strict';
import { createAgentsHandler } from '../netlify/functions/agents.mjs';
import { createChatHandler } from '../netlify/functions/agent-chat.mjs';
import { createApproveHandler } from '../netlify/functions/agent-approve.mjs';
import { createGitHub } from '../netlify/functions/lib/github.mjs';
import { checkPath } from '../netlify/functions/lib/policy.mjs';
import { buildProposal, validateApproval } from '../netlify/functions/lib/proposal.mjs';
import { validateHistory } from '../netlify/functions/lib/chat.mjs';
import { getTeam, systemPromptFor } from '../netlify/functions/lib/team.mjs';

const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.test.signature';
const env = {
  SUPABASE_URL: 'https://demo.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo',
  ANTHROPIC_API_KEY: 'test-key', GITHUB_TOKEN: 'ghp_test', GITHUB_REPO: 'owner/tuck', GITHUB_BRANCH: 'main'
};

// Fake Supabase: role decided per test.
function supabaseFetch(role) {
  return async (url) => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1', email: 'owner@example.com' }), { status: 200 });
    if (url.includes('/rest/v1/profiles')) return new Response(JSON.stringify(role ? [{ role }] : []), { status: 200 });
    return null;
  };
}

// Fake GitHub repo held in memory, speaking the real REST shapes.
function fakeRepo(files) {
  const state = { files: { ...files }, head: 'c0', commits: [] };
  const sha = (s) => 'sha-' + Buffer.from(s).toString('base64').slice(0, 12);
  const fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    const m = u.pathname.replace('/repos/owner/tuck', '');
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    state.lastAuth = init.headers?.authorization;
    if (method === 'GET' && m.startsWith('/contents/')) {
      const p = decodeURIComponent(m.slice('/contents/'.length));
      if (!(p in state.files)) return new Response('{}', { status: 404 });
      return Response.json({ type: 'file', sha: sha(state.files[p]), content: Buffer.from(state.files[p]).toString('base64') });
    }
    if (method === 'GET' && m.startsWith('/git/trees/')) return Response.json({ tree: Object.keys(state.files).map((path) => ({ path, type: 'blob' })) });
    if (method === 'GET' && m === '/git/ref/heads/main') return Response.json({ object: { sha: state.head } });
    if (method === 'GET' && m.startsWith('/git/commits/')) return Response.json({ tree: { sha: 't-' + state.head } });
    if (method === 'POST' && m === '/git/trees') { state.pendingTree = body; return Response.json({ sha: 'newtree' }); }
    if (method === 'POST' && m === '/git/commits') { state.pendingCommit = body; return Response.json({ sha: 'c1', html_url: 'https://github.com/owner/tuck/commit/c1' }); }
    if (method === 'PATCH' && m === '/git/refs/heads/main') {
      for (const e of state.pendingTree.tree) state.files[e.path] = e.content;
      state.head = body.sha; state.commits.push(state.pendingCommit.message);
      return Response.json({ object: { sha: body.sha } });
    }
    return new Response('unexpected ' + method + ' ' + m, { status: 500 });
  };
  return { state, fetch, sha };
}

function combinedFetch(role, repo) {
  const sb = supabaseFetch(role);
  return async (url, init) => (await sb(url, init)) || repo.fetch(url, init);
}

// Fake Anthropic client that replays scripted responses and records requests.
function fakeClient(script) {
  const requests = [];
  const create = async (params, opts) => {
    requests.push({ params: JSON.parse(JSON.stringify(params)), opts });
    const next = script.shift();
    if (!next) throw new Error('no more scripted responses');
    return typeof next === 'function' ? next(params) : next;
  };
  return { requests, messages: { create }, beta: { messages: { create } } };
}
const memStore = () => { const m = new Map(); return { get: async (k) => m.get(k), set: async (k, v) => m.set(k, v) }; };
const req = (path, method = 'GET', body, token = TOKEN) => new Request('https://tuck.test' + path, {
  method, headers: token ? { authorization: 'Bearer ' + token, 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
});

test('team bundle has every agent with a persona, model and knowledge', () => {
  const team = getTeam();
  assert.equal(team.agents.length, 14);
  for (const a of team.agents) {
    assert.ok(a.name && a.personality && ['opus', 'sonnet', 'haiku'].includes(a.model), a.slug);
    assert.ok(team.knowledge[a.slug].length > 0, a.slug + ' knowledge');
    assert.match(systemPromptFor(a, team), /Before you answer/);
  }
  assert.ok(team.agents.find((a) => a.slug === 'ui-designer-apple-liquid-glass' && a.name === 'Sable'));
  assert.ok(team.agents.find((a) => a.slug === 'ux-designer-apple-hig' && a.name === 'Wren'));
});

test('agents list: 401 without a token, 403 for normal users, 200 for the super admin', async () => {
  const repo = fakeRepo({});
  assert.equal((await createAgentsHandler({ env, fetch: combinedFetch('user', repo) })(req('/api/agents', 'GET', null, null))).status, 401);
  const forbidden = await createAgentsHandler({ env, fetch: combinedFetch('user', repo) })(req('/api/agents'));
  assert.equal(forbidden.status, 403);
  assert.equal((await createAgentsHandler({ env, fetch: combinedFetch(null, repo) })(req('/api/agents'))).status, 403);
  const ok = await createAgentsHandler({ env, fetch: combinedFetch('super_admin', repo) })(req('/api/agents'));
  assert.equal(ok.status, 200);
  const data = await ok.json();
  assert.equal(data.agents.length, 14);
  assert.equal(data.agents.find((a) => a.slug === 'orchestrator').modelId, 'claude-opus-5-5');
  assert.ok(!JSON.stringify(data).includes('test-key'), 'never leaks secrets');
});

test('path policy blocks server code, secrets and traversal', () => {
  for (const p of ['public/plan.html', 'tests/x.test.js', 'docs/a.md', '.claude/skills/x/SKILL.md']) assert.ok(checkPath(p).ok, p);
  for (const p of ['public/_headers', 'netlify/functions/agents.mjs', 'supabase/migrations/a.sql', 'netlify.toml', 'package.json', '../x', 'public/../netlify.toml', '/public/a', 'public/.env.local', 'public/config.js']) {
    assert.equal(checkPath(p).ok, false, p);
  }
});

test('history validation merges, trims and requires a final user message', () => {
  assert.equal(validateHistory([]).ok, false);
  assert.equal(validateHistory([{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'yo' }]).ok, false);
  const v = validateHistory([{ role: 'assistant', content: 'x' }, { role: 'user', content: 'a' }, { role: 'user', content: 'b' }]);
  assert.deepEqual(v.messages, [{ role: 'user', content: 'a\n\nb' }]);
  assert.equal(validateHistory([{ role: 'user', content: 'x'.repeat(5000) }]).ok, false);
});

test('chat: agent reads a file, proposes an edit, and gets a diff back (nothing committed)', async () => {
  const repo = fakeRepo({ 'public/plan.html': '<h1>Payday Plan</h1>\n<p>Old line</p>\n' });
  const client = fakeClient([
    { stop_reason: 'tool_use', usage: { input_tokens: 10, output_tokens: 5 }, content: [
      { type: 'text', text: 'Let me look.' },
      { type: 'tool_use', id: 't1', name: 'read_file', input: { path: 'public/plan.html' } }] },
    (params) => {
      const last = params.messages.at(-1);
      assert.equal(last.role, 'user');
      assert.equal(last.content[0].type, 'tool_result');
      assert.match(last.content[0].content, /Old line/);
      return { stop_reason: 'tool_use', usage: { input_tokens: 10, output_tokens: 5 }, content: [
        { type: 'text', text: 'Here is the change.' },
        { type: 'tool_use', id: 't2', name: 'propose_changes', input: { summary: 'Reword the plan intro', files: [{ path: 'public/plan.html', edits: [{ old_str: '<p>Old line</p>', new_str: '<p>New line</p>' }] }] } }] };
    }
  ]);
  const handler = createChatHandler({ env, fetch: combinedFetch('super_admin', repo), client, store: memStore() });
  const res = await handler(req('/api/agent-chat', 'POST', { agent: 'copy-editor', messages: [{ role: 'user', content: 'Change the intro line' }] }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.reply, 'Here is the change.');
  assert.equal(data.proposal.files[0].after, '<h1>Payday Plan</h1>\n<p>New line</p>\n');
  assert.equal(data.proposal.files[0].sha, repo.sha('<h1>Payday Plan</h1>\n<p>Old line</p>\n'));
  assert.equal(repo.state.commits.length, 0, 'chat never commits');
  // Haiku agent uses the plain endpoint, its own model and low effort.
  assert.equal(client.requests[0].params.model, 'claude-haiku-5-5');
  assert.equal(client.requests[0].params.output_config.effort, 'low');
  assert.ok(!('fallbacks' in client.requests[0].params));
  assert.match(client.requests[0].params.system[0].text, /Name: Hazel/);
});

test('chat: opus agents use server-side fallbacks; disallowed paths come back as tool errors', async () => {
  const repo = fakeRepo({ 'netlify.toml': '[build]\n' });
  const client = fakeClient([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'propose_changes', input: { summary: 'x', files: [{ path: 'netlify.toml', edits: [{ old_str: '[build]', new_str: '[b]' }] }] } }] },
    (params) => {
      const r = params.messages.at(-1).content[0];
      assert.equal(r.is_error, true);
      assert.match(r.content, /Agents may only change files/);
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'netlify.toml needs a human.' }] };
    }
  ]);
  const res = await createChatHandler({ env, fetch: combinedFetch('super_admin', repo), client, store: memStore() })(
    req('/api/agent-chat', 'POST', { agent: 'security-engineer', messages: [{ role: 'user', content: 'edit netlify.toml' }] }));
  const data = await res.json();
  assert.equal(data.proposal, null);
  assert.equal(data.reply, 'netlify.toml needs a human.');
  assert.equal(client.requests[0].params.model, 'claude-opus-5-5');
  assert.equal(client.requests[0].params.fallbacks, 'default');
  assert.deepEqual(client.requests[0].params.betas, ['server-side-fallback-2026-07-01']);
});

test('chat: stops before the Netlify time limit', async () => {
  let t = 0;
  const repo = fakeRepo({ 'docs/a.md': 'a' });
  const client = fakeClient([
    () => { t += 45000; return { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'read_file', input: { path: 'docs/a.md' } }] }; }
  ]);
  const res = await createChatHandler({ env, fetch: combinedFetch('super_admin', repo), client, store: memStore(), now: () => t })(
    req('/api/agent-chat', 'POST', { agent: 'orchestrator', messages: [{ role: 'user', content: 'go' }] }));
  const data = await res.json();
  assert.equal(data.timedOut, true);
  assert.match(data.reply, /ran out of time/);
  assert.equal(client.requests.length, 1);
});

test('chat: daily limit, kill switch and unknown agents', async () => {
  const repo = fakeRepo({});
  const store = memStore();
  const mk = (e) => createChatHandler({ env: { ...env, ...e }, fetch: combinedFetch('super_admin', repo), client: fakeClient([{ stop_reason: 'end_turn', content: [{ type: 'text', text: 'hi' }] }]), store });
  const body = { agent: 'qa-engineer', messages: [{ role: 'user', content: 'hi' }] };
  assert.equal((await mk({ AGENT_DAILY_LIMIT: '1' })(req('/api/agent-chat', 'POST', body))).status, 200);
  assert.equal((await mk({ AGENT_DAILY_LIMIT: '1' })(req('/api/agent-chat', 'POST', body))).status, 429);
  assert.equal((await mk({ AGENTS_ENABLED: 'false' })(req('/api/agent-chat', 'POST', body))).status, 503);
  assert.equal((await mk({})(req('/api/agent-chat', 'POST', { ...body, agent: 'nobody' }))).status, 400);
  assert.equal((await createChatHandler({ env, fetch: combinedFetch('user', repo), store })(req('/api/agent-chat', 'POST', body))).status, 403);
});

test('approve: commits the exact files in one commit and moves main', async () => {
  const before = '<p>Old</p>';
  const repo = fakeRepo({ 'public/plan.html': before, 'docs/a.md': 'x' });
  const built = await buildProposal({ summary: 'Update plan copy', files: [
    { path: 'public/plan.html', edits: [{ old_str: 'Old', new_str: 'New' }] },
    { path: 'docs/new.md', new_file_content: '# New doc\n' }] }, (p) => createGitHub({ token: 't', repo: 'owner/tuck', fetch: repo.fetch }).readFile(p));
  assert.ok(built.ok, built.error);
  const res = await createApproveHandler({ env, fetch: combinedFetch('super_admin', repo) })(
    req('/api/agent-approve', 'POST', { agent: 'Hazel', proposal: built.proposal }));
  assert.equal(res.status, 200, await res.clone().text());
  const data = await res.json();
  assert.equal(data.commit.sha, 'c1');
  assert.equal(repo.state.files['public/plan.html'], '<p>New</p>');
  assert.equal(repo.state.files['docs/new.md'], '# New doc\n');
  assert.match(repo.state.commits[0], /^Update plan copy\n\nApproved on the Tuck Agents page/);
  assert.match(repo.state.commits[0], /Approved by: super admin$/);
  assert.ok(!repo.state.commits[0].includes('@') && !repo.state.commits[0].includes('u1'), 'commit must not contain the approver email or id');
  assert.equal(repo.state.pendingCommit.parents[0], 'c0');
  assert.equal(repo.state.lastAuth, 'Bearer ghp_test');
});

test('approve: refuses stale files, blocked paths, and non-admins', async () => {
  const repo = fakeRepo({ 'public/plan.html': 'changed meanwhile' });
  const stale = { summary: 's', files: [{ path: 'public/plan.html', after: 'x', sha: 'sha-old' }] };
  assert.equal((await createApproveHandler({ env, fetch: combinedFetch('super_admin', repo) })(req('/api/agent-approve', 'POST', { proposal: stale }))).status, 409);
  const blocked = { summary: 's', files: [{ path: 'netlify/functions/agents.mjs', after: 'x', sha: null }] };
  assert.equal((await createApproveHandler({ env, fetch: combinedFetch('super_admin', repo) })(req('/api/agent-approve', 'POST', { proposal: blocked }))).status, 400);
  assert.equal((await createApproveHandler({ env, fetch: combinedFetch('user', repo) })(req('/api/agent-approve', 'POST', { proposal: stale }))).status, 403);
  assert.equal(validateApproval({ proposal: { summary: '', files: [] } }).ok, false);
  assert.equal(repo.state.commits.length, 0);
});
