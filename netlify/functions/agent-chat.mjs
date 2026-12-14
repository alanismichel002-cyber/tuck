// POST /api/agent-chat - one chat turn with one agent (super admin only).
import Anthropic from '@anthropic-ai/sdk';
import { requireSuperAdmin } from './lib/auth.mjs';
import { json, errors, agentsEnabled } from './lib/http.mjs';
import { getTeam } from './lib/team.mjs';
import { runAgentTurn, validateHistory } from './lib/chat.mjs';
import { createGitHub } from './lib/github.mjs';
import { takeDailySlot, defaultStore } from './lib/ratelimit.mjs';

export function createChatHandler(deps = {}) {
  return async (req) => {
    const env = deps.env || process.env;
    if (req.method !== 'POST') return errors.method();
    if (!agentsEnabled(env)) return errors.disabled();
    const who = await requireSuperAdmin(req, { env, fetch: deps.fetch || globalThis.fetch });
    if (!who.ok) return who.response;
    if (!env.ANTHROPIC_API_KEY && !deps.client) return json(500, { error: 'ANTHROPIC_API_KEY is not set in Netlify.' });
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json(500, { error: 'GITHUB_TOKEN and GITHUB_REPO must be set in Netlify.' });

    let body;
    try { body = await req.json(); } catch { return errors.badRequest('Send JSON.'); }
    const team = deps.team || getTeam();
    const agent = team.agents.find((a) => a.slug === body?.agent);
    if (!agent) return errors.badRequest('Unknown agent.');
    const hist = validateHistory(body.messages);
    if (!hist.ok) return errors.badRequest(hist.error);

    const limit = Number(env.AGENT_DAILY_LIMIT || 40);
    const store = deps.store || (await defaultStore());
    const slot = await takeDailySlot(store, who.user.id, limit);
    if (!slot.ok) return json(429, { error: `Daily limit reached (${limit} messages). Raise AGENT_DAILY_LIMIT in Netlify if you need more.` });

    const client = deps.client || new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const github = deps.github || createGitHub({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH || 'main', fetch: deps.fetch || globalThis.fetch });
    try {
      const result = await runAgentTurn({ agent, team, history: hist.messages, client, github, now: deps.now });
      return json(200, { ...result, agent: { slug: agent.slug, name: agent.name }, usedToday: slot.used, limit });
    } catch (err) {
      const status = err?.status;
      const msg = status === 401 ? 'The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.'
        : status === 429 ? 'The Claude API is rate limited right now. Wait a minute and try again.'
        : status === 529 || status === 503 ? 'The Claude API is busy. Try again in a moment.'
        : err?.name === 'APIConnectionTimeoutError' ? 'The agent took too long. Ask for something smaller.'
        : 'The agent hit an error: ' + String(err?.message || err).slice(0, 200);
      return json(502, { error: msg });
    }
  };
}

export default createChatHandler();
export const config = { path: '/api/agent-chat', method: ['POST'] };
