---
name: agent-authoring
description: The exact file formats for Tuck's Claude Code subagents, skills and knowledge folders. Use when creating or editing an agent or skill.
---

# Agent authoring

## Subagent file: `.claude/agents/<name>.md`
```markdown
---
name: kebab-case-name          # required
description: When to use it     # required, one or two sentences
model: opus | sonnet | haiku    # the brain (see docs/agent-brains.md)
tools: Read, Grep               # optional; omit to inherit all tools
skills:                         # optional YAML list; full skill text is preloaded
  - tuck-conventions
---
# <Persona>, <role>
## Who you are
Name: <first name>
Personality: <one or two sentences>
## Your job
## Before you answer   (read knowledge/<name>/ first; prefer it over memory)
## Rules
## How you work with the team
```
The Agents page reads `Name:` and `Personality:` from this file, so keep those two lines exactly.

## Skill: `.claude/skills/<name>/SKILL.md`
Frontmatter `name` and `description`, then the playbook. One topic per skill; shared rules live here, not copied into agents.

## Knowledge: `knowledge/<agent>/`
- `README.md`: what to read when.
- `docs/`: notes from official documentation. Each starts with `Source:` (URL) and `Notes written:` (date).
- `examples/`: small worked examples. JavaScript examples must run with `node` and are run by `npm test`.

After changing the team, run `npm run build:team` and update `docs/expert-roster.md` and `docs/agent-brains.md`.
