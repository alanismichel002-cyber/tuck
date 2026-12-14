// Run: node knowledge/agent-console-engineer/examples/apply-edits.mjs
import { applyEdits } from '../../../netlify/functions/lib/proposal.mjs';
const before = '<h1>Safe to spend</h1>\n<p>Hi</p>\n';
const r = applyEdits(before, [{ old_str: '<p>Hi</p>', new_str: '<p>Hello</p>' }]);
console.log(r);
if (!r.ok || r.content !== '<h1>Safe to spend</h1>\n<p>Hello</p>\n') throw new Error('edit failed');
const bad = applyEdits(before, [{ old_str: 'missing', new_str: 'x' }]);
if (bad.ok) throw new Error('should fail when old_str is missing');
console.log('missing old_str ->', bad.error);
