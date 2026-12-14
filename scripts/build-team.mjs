// Bundles .claude/agents, .claude/skills and knowledge/ into one JSON file the
// Netlify Functions import. Runs on every Netlify build (npm run build).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'netlify/functions/_generated/team.json');
const MAX_KNOWLEDGE_CHARS = 60000;

export function parseAgent(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const fm = {};
  let listKey = null;
  for (const line of m[1].split('\n')) {
    const item = /^\s+-\s+(.+)$/.exec(line);
    if (item && listKey) { fm[listKey].push(item[1].trim()); continue; }
    const kv = /^([A-Za-z]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    if (kv[2] === '') { fm[kv[1]] = []; listKey = kv[1]; } else { fm[kv[1]] = kv[2].trim(); listKey = null; }
  }
  const body = m[2].trim();
  const name = /^Name:\s*(.+)$/m.exec(body)?.[1].trim();
  const personality = /^Personality:\s*(.+)$/m.exec(body)?.[1].trim();
  for (const [k, v] of Object.entries({ name: fm.name, description: fm.description, model: fm.model, persona: name, personality })) {
    if (!v) throw new Error(`${file}: missing ${k}`);
  }
  if (!['opus', 'sonnet', 'haiku'].includes(fm.model)) throw new Error(`${file}: model must be opus, sonnet or haiku`);
  return { slug: fm.name, name, model: fm.model, description: fm.description, personality, skills: Array.isArray(fm.skills) ? fm.skills : [], body };
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  }).sort();
}

export function buildTeam() {
  const agentDir = path.join(root, '.claude/agents');
  const agents = fs.readdirSync(agentDir).filter((f) => f.endsWith('.md')).sort()
    .map((f) => parseAgent(fs.readFileSync(path.join(agentDir, f), 'utf8'), f))
    .sort((a, b) => (a.slug === 'orchestrator' ? -1 : b.slug === 'orchestrator' ? 1 : a.slug.localeCompare(b.slug)));
  const skills = {};
  for (const d of fs.readdirSync(path.join(root, '.claude/skills')).sort()) {
    const f = path.join(root, '.claude/skills', d, 'SKILL.md');
    if (fs.existsSync(f)) skills[d] = fs.readFileSync(f, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  }
  const knowledge = {};
  for (const a of agents) {
    for (const s of a.skills) if (!skills[s]) throw new Error(`${a.slug}: unknown skill ${s}`);
    const files = walk(path.join(root, 'knowledge', a.slug)).filter((f) => /\.(md|txt|js|mjs|css|json|sql|html)$/.test(f));
    if (!files.length) throw new Error(`${a.slug}: knowledge folder is empty`);
    let used = 0;
    knowledge[a.slug] = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      if (used + text.length > MAX_KNOWLEDGE_CHARS) { console.warn(`knowledge/${a.slug}: skipped ${path.relative(root, f)} (over ${MAX_KNOWLEDGE_CHARS} chars)`); continue; }
      used += text.length;
      knowledge[a.slug].push({ path: path.relative(root, f), text });
    }
  }
  return { generatedAt: new Date().toISOString(), agents, skills, knowledge };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const team = buildTeam();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(team));
  console.log(`team.json: ${team.agents.length} agents, ${Object.keys(team.skills).length} skills, ${Object.values(team.knowledge).flat().length} knowledge files`);
}
