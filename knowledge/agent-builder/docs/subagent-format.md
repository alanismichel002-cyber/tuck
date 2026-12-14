# Subagent file format

Source: https://code.claude.com/docs/en/sub-agents
Notes written: 2026-12-14

- Markdown file with YAML frontmatter between `---` lines. Only `name` and `description` are required.
- `name`: unique, up to 256 characters, no `:`.
- `tools`: comma-separated string or YAML list; omit to inherit all tools.
- `model`: `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`.
- `skills`: YAML list of skill names; each skill's full content is preloaded at startup.
- Other optional fields include `effort`, `maxTurns`, `memory`, `color`, `permissionMode`.
- Unknown fields are ignored without an error (find typos with `claude --debug`).
- Project agents: `.claude/agents/`. User agents: `~/.claude/agents/`.
