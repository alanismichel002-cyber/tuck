// GET /api/agents - list the team (super admin only).
import { requireSuperAdmin } from './lib/auth.mjs';
import { json, errors } from './lib/http.mjs';
import { getTeam, publicAgentList } from './lib/team.mjs';

export function createAgentsHandler(deps = {}) {
  return async (req) => {
    const env = deps.env || process.env;
    if (req.method !== 'GET') return errors.method();
    const who = await requireSuperAdmin(req, { env, fetch: deps.fetch || globalThis.fetch });
    if (!who.ok) return who.response;
    const team = deps.team || getTeam();
    return json(200, {
      agents: publicAgentList(team),
      generatedAt: team.generatedAt,
      enabled: String(env.AGENTS_ENABLED ?? 'true').toLowerCase() !== 'false',
      canCommit: Boolean(env.GITHUB_TOKEN && env.GITHUB_REPO),
      canChat: Boolean(env.ANTHROPIC_API_KEY),
      branch: env.GITHUB_BRANCH || 'main'
    });
  };
}

export default createAgentsHandler();
export const config = { path: '/api/agents', method: ['GET'] };
