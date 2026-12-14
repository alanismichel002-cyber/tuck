import { checkPath, LIMITS } from './policy.mjs';

// Apply find-and-replace edits. Each old_str must appear exactly once.
export function applyEdits(content, edits) {
  let out = content;
  for (const [i, e] of (edits || []).entries()) {
    if (!e || typeof e.old_str !== 'string' || typeof e.new_str !== 'string' || !e.old_str) {
      return { ok: false, error: `Edit ${i + 1} needs old_str and new_str.` };
    }
    const first = out.indexOf(e.old_str);
    if (first === -1) return { ok: false, error: `Edit ${i + 1}: old_str was not found in the file.` };
    if (out.indexOf(e.old_str, first + 1) !== -1) return { ok: false, error: `Edit ${i + 1}: old_str appears more than once; include more surrounding text.` };
    out = out.slice(0, first) + e.new_str + out.slice(first + e.old_str.length);
  }
  return { ok: true, content: out };
}

// Turn the model's propose_changes input into before/after files.
// readFile(path) -> { content, sha } or null when the file does not exist.
export async function buildProposal(input, readFile) {
  if (!input || typeof input.summary !== 'string' || !Array.isArray(input.files) || input.files.length === 0) {
    return { ok: false, error: 'propose_changes needs a summary and at least one file.' };
  }
  if (input.files.length > LIMITS.maxFilesPerProposal) return { ok: false, error: `At most ${LIMITS.maxFilesPerProposal} files per proposal.` };
  const files = [];
  const seen = new Set();
  for (const f of input.files) {
    const pathCheck = checkPath(f && f.path);
    if (!pathCheck.ok) return pathCheck;
    if (seen.has(f.path)) return { ok: false, error: `${f.path} is listed twice; combine its edits.` };
    seen.add(f.path);
    const current = await readFile(f.path);
    let after;
    if (typeof f.new_file_content === 'string') {
      if (current) return { ok: false, error: `${f.path} already exists; use edits instead of new_file_content.` };
      after = f.new_file_content;
    } else {
      if (!current) return { ok: false, error: `${f.path} does not exist; use new_file_content to create it.` };
      const r = applyEdits(current.content, f.edits);
      if (!r.ok) return { ok: false, error: `${f.path}: ${r.error}` };
      after = r.content;
    }
    if (Buffer.byteLength(after, 'utf8') > LIMITS.maxFileBytes) return { ok: false, error: `${f.path} would be larger than ${LIMITS.maxFileBytes} bytes.` };
    files.push({ path: f.path, before: current ? current.content : '', after, sha: current ? current.sha : null });
  }
  return { ok: true, proposal: { summary: input.summary.slice(0, 300), files } };
}

// Check a proposal sent back by the browser on Approve.
export function validateApproval(body) {
  const p = body && body.proposal;
  if (!p || typeof p.summary !== 'string' || !p.summary.trim() || !Array.isArray(p.files) || !p.files.length) {
    return { ok: false, error: 'Nothing to approve.' };
  }
  if (p.files.length > LIMITS.maxFilesPerProposal) return { ok: false, error: 'Too many files.' };
  const seen = new Set();
  for (const f of p.files) {
    const c = checkPath(f && f.path);
    if (!c.ok) return c;
    if (seen.has(f.path)) return { ok: false, error: `${f.path} is listed twice.` };
    seen.add(f.path);
    if (typeof f.after !== 'string') return { ok: false, error: `${f.path} has no content.` };
    if (Buffer.byteLength(f.after, 'utf8') > LIMITS.maxFileBytes) return { ok: false, error: `${f.path} is too large.` };
    if (f.sha !== null && typeof f.sha !== 'string') return { ok: false, error: `${f.path} has a bad sha.` };
  }
  return { ok: true, proposal: { summary: p.summary.trim().slice(0, 300), files: p.files.map((f) => ({ path: f.path, after: f.after, sha: f.sha })) } };
}
