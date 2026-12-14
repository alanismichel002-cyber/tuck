# GitHub fine-grained tokens

Source: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
Notes written: 2026-12-14

- Fine-grained personal access tokens can be limited to specific repositories and specific permissions, and must have an expiration.
- Tuck needs: Repository access = only `tuck`; Permissions = Contents: Read and write (Metadata: Read is added automatically).
- Store it only as the Netlify secret `GITHUB_TOKEN`. Revoke it at github.com/settings/personal-access-tokens if it leaks.
- Optional: protect `main` with a ruleset but allow this token's commits, or point `GITHUB_BRANCH` at a staging branch.
