# LLM application risks

Source: https://genai.owasp.org/llm-top-10/
Notes written: 2026-12-14

- Prompt injection: content the agent reads (files, issues, web pages) can contain instructions. The agent can only *propose* changes; a human approves every commit.
- Excessive agency: limit tools to read files and propose edits; no shell, no network beyond GitHub reads.
- Unbounded consumption: daily message limit, max tokens per turn, kill switch, low spend limit on the Anthropic workspace.
- Sensitive information disclosure: agents never receive secrets; the system prompt contains only repo files.
