# Running subagents in waves

Source: https://code.claude.com/docs/en/sub-agents
Notes written: 2026-12-14

- Subagents run in their own context window with their own model and tools; the lead only sees their final report. Keep the hand-off message self-contained: goal, files, constraints, what to return.
- Claude Code can run several subagents at the same time when they are launched together. Launch every expert whose inputs are ready in the same message.
- A subagent cannot see the lead's conversation. Pass file paths and decisions explicitly.
- Project subagents live in `.claude/agents/`; new agents may only load in a new session.
- Skills listed in an agent's `skills:` field are preloaded in full into that agent's context.
