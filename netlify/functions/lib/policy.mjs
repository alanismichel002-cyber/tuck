// What the agents are allowed to change, and how much. Reviewed by security-engineer.
export const ALLOWED_PREFIXES = ['public/', 'docs/', 'knowledge/', 'tests/', '.claude/agents/', '.claude/skills/'];
export const BLOCKED_PATHS = ['public/_headers', 'public/_redirects', 'public/config.js'];
export const LIMITS = {
  maxFilesPerProposal: 8,
  maxFileBytes: 200_000,
  maxMessageChars: 4_000,
  maxHistoryMessages: 20,
  maxModelRounds: 6,
  turnBudgetMs: 48_000
};

export function checkPath(path) {
  if (typeof path !== 'string' || !path) return { ok: false, error: 'Path is required.' };
  if (path.startsWith('/') || path.includes('\\') || path.includes('\0')) return { ok: false, error: `Path must be relative: ${path}` };
  const parts = path.split('/');
  if (parts.some((p) => p === '..' || p === '.' || p === '')) return { ok: false, error: `Path may not contain "..", "." or empty parts: ${path}` };
  if (parts.some((p) => p.startsWith('.env'))) return { ok: false, error: `Environment files are off limits: ${path}` };
  if (BLOCKED_PATHS.includes(path)) return { ok: false, error: `${path} is protected. Ask the owner to change it by hand.` };
  if (!ALLOWED_PREFIXES.some((p) => path.startsWith(p))) {
    return { ok: false, error: `Agents may only change files in ${ALLOWED_PREFIXES.join(', ')}. Not allowed: ${path}` };
  }
  return { ok: true };
}
