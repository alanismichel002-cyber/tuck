// Runs every JavaScript example in knowledge/*/examples so the team's examples stay true.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let ran = 0;
for (const agent of fs.readdirSync(path.join(root, 'knowledge')).sort()) {
  const dir = path.join(root, 'knowledge', agent, 'examples');
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => /\.(m?js)$/.test(x)).sort()) {
    execFileSync(process.execPath, [path.join(dir, f)], { stdio: 'pipe', env: { ...process.env, NODE_NO_WARNINGS: '1' } });
    ran++;
  }
}
console.log(`knowledge examples: ${ran} ran OK`);
