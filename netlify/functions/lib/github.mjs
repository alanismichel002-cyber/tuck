// Minimal GitHub REST client for reading files and making one atomic commit.
export function createGitHub({ token, repo, branch = 'main', fetch = globalThis.fetch }) {
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo || '')) throw new Error('GITHUB_TOKEN and GITHUB_REPO (owner/name) must be set.');
  const base = `https://api.github.com/repos/${repo}`;
  async function gh(path, init = {}) {
    const res = await fetch(base + path, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'tuck-agent-console',
        ...(init.body ? { 'content-type': 'application/json' } : {})
      }
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`GitHub ${init.method || 'GET'} ${path} failed: ${res.status} ${text.slice(0, 200)}`);
    }
    return res.json();
  }
  const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

  return {
    branch,
    async readFile(path) {
      const data = await gh(`/contents/${encPath(path)}?ref=${encodeURIComponent(branch)}`);
      if (!data || Array.isArray(data) || data.type !== 'file') return null;
      return { content: Buffer.from(data.content || '', 'base64').toString('utf8'), sha: data.sha };
    },
    async listFiles(prefix = '') {
      const data = await gh(`/git/trees/${encodeURIComponent(branch)}?recursive=1`);
      return (data?.tree || []).filter((t) => t.type === 'blob' && t.path.startsWith(prefix)).map((t) => t.path);
    },
    async blobSha(path) {
      const data = await gh(`/contents/${encPath(path)}?ref=${encodeURIComponent(branch)}`);
      return data && !Array.isArray(data) ? data.sha : null;
    },
    async commitFiles(files, message) {
      const ref = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
      if (!ref) throw new Error(`Branch ${branch} not found.`);
      const parent = ref.object.sha;
      const commit = await gh(`/git/commits/${parent}`);
      const tree = await gh('/git/trees', {
        method: 'POST',
        body: JSON.stringify({
          base_tree: commit.tree.sha,
          tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', content: f.after }))
        })
      });
      const created = await gh('/git/commits', {
        method: 'POST',
        body: JSON.stringify({ message, tree: tree.sha, parents: [parent] })
      });
      await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, {
        method: 'PATCH',
        body: JSON.stringify({ sha: created.sha, force: false })
      });
      return { sha: created.sha, url: created.html_url || `https://github.com/${repo}/commit/${created.sha}` };
    }
  };
}
