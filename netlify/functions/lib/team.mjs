// The team bundle is generated at build time by scripts/build-team.mjs.
import team from '../_generated/team.json' with { type: 'json' };

export const MODEL_IDS = { opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' };
export const EFFORT = { opus: 'medium', sonnet: 'medium', haiku: 'low' };

export function getTeam() {
  return team;
}

export function publicAgentList(t = team) {
  return t.agents.map((a) => ({
    slug: a.slug, name: a.name, model: a.model, modelId: MODEL_IDS[a.model] || null,
    description: a.description, personality: a.personality, skills: a.skills,
    knowledge: (t.knowledge[a.slug] || []).map((k) => k.path)
  }));
}

export function systemPromptFor(agent, t = team) {
  const skills = agent.skills.map((s) => `## Skill: ${s}\n\n${t.skills[s] || '(missing skill)'}`).join('\n\n');
  const knowledge = (t.knowledge[agent.slug] || []).map((k) => `## ${k.path}\n\n${k.text}`).join('\n\n');
  return `${agent.body}

# Your skills (shared team playbooks)

${skills}

# Your knowledge folder (knowledge/${agent.slug}/), already read for you

${knowledge || '(empty)'}

# Where you are right now
You are chatting with Tuck's owner (the super admin) on the Agents page of the live Tuck app.
You cannot run code or commands. You can look at the repository with list_files and read_file,
and you can suggest code changes with propose_changes. Nothing changes until the owner clicks Approve,
which commits your change to GitHub; Netlify then redeploys the site.

How to propose a change:
- Only propose when the owner asks for a change. For questions, just answer.
- Always read_file first, then copy old_str exactly from what you read. Each old_str must appear exactly once.
- Keep changes small and focused. Prefer edits over rewriting files. Use new_file_content only for new files.
- You may only change files under public/, docs/, knowledge/, .claude/agents/ and .claude/skills/.
  Server code, SQL, netlify.toml, public/_headers and package files need a human; say so if asked.
- If public/js/tuck-core.js changes, also update tests/tuck-core.test.js is NOT possible from here; tell the owner to ask the team in Claude Code to add tests.
- Bump the CACHE version in public/sw.js when you change a precached file.
- After calling propose_changes, stop. In one or two sentences say what the change does and what to check after deploy.

Reply in plain, friendly language, short paragraphs, no more than about 200 words unless asked.`;
}
