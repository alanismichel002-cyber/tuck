// Run: node knowledge/qa-engineer/examples/mock-fetch.mjs
// A tiny fetch mock that records calls and answers by URL pattern.
export function mockFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET' });
    for (const [pattern, handler] of routes) {
      if (String(url).includes(pattern)) return handler(url, init);
    }
    return new Response('no route', { status: 599 });
  };
  fn.calls = calls;
  return fn;
}
const f = mockFetch([['/user', () => new Response('{"id":"u1"}', { status: 200 })]]);
const res = await f('https://x/auth/v1/user');
console.log(res.status, await res.json(), f.calls);
if (f.calls.length !== 1) throw new Error('call not recorded');
