// Run: node knowledge/netlify-engineer/examples/env-check.mjs
const required = {
  SUPABASE_URL: 'public', SUPABASE_PUBLISHABLE_KEY: 'public',
  ANTHROPIC_API_KEY: 'secret', GITHUB_TOKEN: 'secret',
  GITHUB_REPO: 'config (owner/name)', GITHUB_BRANCH: 'config (default main)',
  AGENTS_ENABLED: 'config (true/false)', AGENT_DAILY_LIMIT: 'config (default 40)'
};
for (const [name, kind] of Object.entries(required)) {
  console.log(name.padEnd(26), kind.padEnd(22), process.env[name] ? 'set' : 'not set here');
}
