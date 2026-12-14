// POST /api/agent-approve - commit an approved proposal to GitHub (super admin only).
import { requireSuperAdmin } from './lib/auth.mjs';
import { json, errors, agentsEnabled } from './lib/http.mjs';
import { validateApproval } from './lib/proposal.mjs';
import { createGitHub } from './lib/github.mjs';

export function createApproveHandler(deps = {}) {
  return async (req) => {
    const env = deps.env || process.env;
    if (req.method !== 'POST') return errors.method();
    if (!agentsEnabled(env)) return errors.disabled();
    const who = await requireSuperAdmin(req, { env, fetch: deps.fetch || globalThis.fetch });
    if (!who.ok) return who.response;
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json(500, { error: 'GITHUB_TOKEN and GITHUB_REPO must be set in Netlify.' });

    let body;
    try { body = await req.json(); } catch { return errors.badRequest('Send JSON.'); }
    const v = validateApproval(body);
    if (!v.ok) return errors.badRequest(v.error);
    const agentName = typeof body.agent === 'string' ? body.agent.replace(/[^\w -]/g, '').slice(0, 40) : 'agent';

    const github = deps.github || createGitHub({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH || 'main', fetch: deps.fetch || globalThis.fetch });
    try {
      // The file must still be exactly what the agent saw.
      for (const f of v.proposal.files) {
        const current = await github.blobSha(f.path);
        if ((current || null) !== (f.sha || null)) {
          return json(409, { error: `${f.path} changed since the agent proposed this. Ask the agent again.` });
        }
      }
      // The repo is public: never put the approver's email or id in the commit message.
      const message = `${v.proposal.summary}\n\nApproved on the Tuck Agents page.\nProposed by: ${agentName}\nApproved by: super admin`;
      const commit = await github.commitFiles(v.proposal.files, message);
      return json(200, { ok: true, commit, branch: github.branch });
    } catch (err) {
      return json(502, { error: 'Commit failed: ' + String(err?.message || err).slice(0, 300) });
    }
  };
}

export default createApproveHandler();
export const config = { path: '/api/agent-approve', method: ['POST'] };
