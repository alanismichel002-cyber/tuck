// Run: node knowledge/pwa-mobile-engineer/examples/cache-rules.js
// The same decision table public/sw.js uses.
function strategy(url, method) {
  const u = new URL(url);
  if (method !== 'GET') return 'network-only';
  // Check other hosts first: Nager's path also starts with /api/.
  if (u.hostname === 'date.nager.at') return 'stale-while-revalidate';
  if (u.hostname.endsWith('supabase.co')) return 'network-only';
  if (u.pathname.startsWith('/.netlify/') || u.pathname.startsWith('/api/')) return 'network-only';
  if (u.pathname.endsWith('.html') || u.pathname.endsWith('/')) return 'network-first';
  return 'cache-first';
}
const cases = [
  ['https://tuck.app/plan.html', 'GET', 'network-first'],
  ['https://tuck.app/api/agent-chat', 'POST', 'network-only'],
  ['https://abc.supabase.co/rest/v1/budgets', 'GET', 'network-only'],
  ['https://date.nager.at/api/v3/PublicHolidays/2026/US', 'GET', 'stale-while-revalidate'],
  ['https://tuck.app/styles.css', 'GET', 'cache-first']
];
for (const [url, m, want] of cases) {
  const got = strategy(url, m);
  console.log(m, url, '->', got);
  if (got !== want) throw new Error(url + ' expected ' + want);
}
