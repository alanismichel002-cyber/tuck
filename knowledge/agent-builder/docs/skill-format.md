# Skill format

Source: https://code.claude.com/docs/en/skills
Notes written: 2026-12-14

- A skill is a folder with a `SKILL.md` file: YAML frontmatter (`name`, `description`) and Markdown instructions.
- Project skills live in `.claude/skills/<skill-name>/SKILL.md`.
- The `description` tells Claude when to use the skill; write it as "what it is + when to use it".
- Supporting files (scripts, templates) can sit next to SKILL.md and be referenced from it.
