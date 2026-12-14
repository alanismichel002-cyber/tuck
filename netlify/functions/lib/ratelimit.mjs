// Daily message counter per user, stored in Netlify Blobs.
export async function takeDailySlot(store, userId, limit, today = new Date().toISOString().slice(0, 10)) {
  const key = `${today}/${userId}`;
  const used = Number((await store.get(key)) || 0);
  if (used >= limit) return { ok: false, used, limit };
  await store.set(key, String(used + 1));
  return { ok: true, used: used + 1, limit };
}

export async function defaultStore() {
  const { getStore } = await import('@netlify/blobs');
  return getStore('agent-usage');
}
