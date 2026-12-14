export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
export const errors = {
  method: () => json(405, { error: 'Method not allowed.' }),
  disabled: () => json(503, { error: 'Agents are switched off (AGENTS_ENABLED=false).' }),
  badRequest: (msg) => json(400, { error: msg })
};
export function agentsEnabled(env) {
  return String(env.AGENTS_ENABLED ?? 'true').toLowerCase() !== 'false';
}
