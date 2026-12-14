// Run: node knowledge/security-engineer/examples/path-policy.mjs
import { checkPath } from '../../../netlify/functions/lib/policy.mjs';
const cases = {
  'public/plan.html': true, 'docs/decisions.md': true, 'knowledge/qa-engineer/docs/x.md': true,
  '.claude/agents/qa-engineer.md': true, 'public/_headers': false, 'netlify/functions/agent-chat.mjs': false,
  'supabase/migrations/x.sql': false, '../etc/passwd': false, 'public/../netlify.toml': false, '/public/x.html': false,
  'package.json': false, 'public/.env': false
};
for (const [p, want] of Object.entries(cases)) {
  const got = checkPath(p).ok;
  console.log(want === got ? 'ok ' : 'BAD', p, got);
  if (want !== got) throw new Error(p);
}
