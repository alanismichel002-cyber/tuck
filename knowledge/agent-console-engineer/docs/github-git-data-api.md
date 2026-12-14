# GitHub REST for reading and committing

Source: https://docs.github.com/en/rest/git ; https://docs.github.com/en/rest/repos/contents
Notes written: 2026-12-14

- Read a file: `GET /repos/{owner}/{repo}/contents/{path}?ref={branch}` returns base64 `content` and the blob `sha`.
- List files: `GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1`.
- Atomic multi-file commit:
  1. `GET /repos/{o}/{r}/git/ref/heads/{branch}` -> commit sha
  2. `GET /repos/{o}/{r}/git/commits/{sha}` -> tree sha
  3. `POST /repos/{o}/{r}/git/trees` with `base_tree` and entries `{ path, mode: '100644', type: 'blob', content }`
  4. `POST /repos/{o}/{r}/git/commits` with `message`, `tree`, `parents: [sha]`
  5. `PATCH /repos/{o}/{r}/git/refs/heads/{branch}` with `{ sha: newCommit }`
- Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`, a `User-Agent`.
