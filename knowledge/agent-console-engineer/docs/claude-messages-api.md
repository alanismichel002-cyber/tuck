# Claude Messages API for the Agents page

Source: https://platform.claude.com/docs/en/api/messages ; https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
Notes written: 2026-12-14

- SDK: `@anthropic-ai/sdk`; `new Anthropic()` reads `ANTHROPIC_API_KEY`. Call `client.messages.create({ model, max_tokens, system, messages, tools })`.
- Model IDs: `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` (no date suffix).
- Tool use loop: when `stop_reason === 'tool_use'`, append the assistant `content` unchanged, run each `tool_use` block, and send all `tool_result` blocks in ONE user message. Stop on `end_turn`, `max_tokens` or `refusal`.
- Opus 5.5 and Sonnet 5.5 reject forced `tool_choice` (`any`/`tool`); use `auto` and say in the prompt which tool to use.
- Opus 5.5 thinking cannot be disabled; control depth with `output_config: { effort }` (Opus default is medium).
- Refusals: check `stop_reason === 'refusal'` before reading content. Server-side fallbacks: beta `server-side-fallback-2026-07-01` with `fallbacks: 'default'` on Opus 5.5 / Sonnet 5.5.
- Parse tool inputs as objects; never string-match their JSON.
