// One chat turn with one agent: a manual tool-use loop on the Claude Messages API.
import { LIMITS } from './policy.mjs';
import { buildProposal } from './proposal.mjs';
import { MODEL_IDS, EFFORT, systemPromptFor } from './team.mjs';

export const TOOLS = [
  {
    name: 'list_files',
    description: 'List files in the Tuck repository (main branch). Optionally filter by a path prefix such as "public/".',
    input_schema: { type: 'object', properties: { prefix: { type: 'string', description: 'Path prefix, e.g. "public/js/"' } } }
  },
  {
    name: 'read_file',
    description: 'Read one file from the Tuck repository (main branch). Always read a file before proposing edits to it.',
    input_schema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] }
  },
  {
    name: 'propose_changes',
    description: 'Propose code changes for the owner to review as a diff. Nothing is committed until the owner clicks Approve. Each edit replaces old_str (copied exactly from read_file, appearing once) with new_str. Use new_file_content only to create a new file.',
    input_schema: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: 'Commit message style summary, under 72 characters.' },
        files: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              path: { type: 'string' },
              edits: { type: 'array', items: { type: 'object', properties: { old_str: { type: 'string' }, new_str: { type: 'string' } }, required: ['old_str', 'new_str'] } },
              new_file_content: { type: 'string' }
            },
            required: ['path']
          }
        }
      },
      required: ['summary', 'files']
    }
  }
];

export function validateHistory(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return { ok: false, error: 'Send at least one message.' };
  if (messages.length > LIMITS.maxHistoryMessages) messages = messages.slice(-LIMITS.maxHistoryMessages);
  while (messages.length && messages[0].role !== 'user') messages = messages.slice(1);
  const clean = [];
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) {
      return { ok: false, error: 'Each message needs a role (user or assistant) and text.' };
    }
    if (m.content.length > LIMITS.maxMessageChars) return { ok: false, error: `Messages are limited to ${LIMITS.maxMessageChars} characters.` };
    if (clean.length && clean[clean.length - 1].role === m.role) clean[clean.length - 1].content += '\n\n' + m.content;
    else clean.push({ role: m.role, content: m.content });
  }
  if (!clean.length || clean[clean.length - 1].role !== 'user') return { ok: false, error: 'The last message must be from you.' };
  return { ok: true, messages: clean };
}

function textOf(content) {
  return content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
}

export async function runAgentTurn({ agent, team, history, client, github, now = Date.now, budgetMs = LIMITS.turnBudgetMs }) {
  const started = now();
  const model = MODEL_IDS[agent.model] || MODEL_IDS.sonnet;
  const useFallbacks = agent.model === 'opus' || agent.model === 'sonnet';
  const messages = history.map((m) => ({ role: m.role, content: m.content }));
  const system = [{ type: 'text', text: systemPromptFor(agent, team), cache_control: { type: 'ephemeral' } }];
  const activity = [];
  let lastText = '';
  let proposal = null;
  let usage = { input_tokens: 0, output_tokens: 0 };

  for (let round = 0; round < LIMITS.maxModelRounds; round++) {
    const remaining = budgetMs - (now() - started);
    if (remaining < 8000) {
      return { reply: (lastText ? lastText + '\n\n' : '') + 'I ran out of time for this message (Netlify allows 60 seconds). Ask me to continue, or ask for a smaller change.', proposal, activity, model, usage, timedOut: true };
    }
    const params = {
      model,
      max_tokens: 8000,
      system,
      tools: TOOLS,
      messages,
      output_config: { effort: EFFORT[agent.model] || 'medium' }
    };
    const opts = { timeout: remaining - 2000, maxRetries: 0 };
    const response = useFallbacks
      ? await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, opts)
      : await client.messages.create(params, opts);

    usage.input_tokens += response.usage?.input_tokens || 0;
    usage.output_tokens += response.usage?.output_tokens || 0;
    const text = textOf(response.content);
    if (text) lastText = text;

    if (response.stop_reason === 'refusal') {
      return { reply: lastText || 'I can\'t help with that request.', proposal: null, activity, model, usage };
    }
    if (response.stop_reason !== 'tool_use') {
      const cut = response.stop_reason === 'max_tokens' ? '\n\n(My answer was cut off. Ask me to continue.)' : '';
      return { reply: (lastText || '(no reply)') + cut, proposal, activity, model, usage };
    }

    messages.push({ role: 'assistant', content: response.content });
    const results = [];
    let proposed = false;
    for (const block of response.content.filter((b) => b.type === 'tool_use')) {
      const input = block.input && typeof block.input === 'object' ? block.input : {};
      try {
        if (block.name === 'list_files') {
          const prefix = typeof input.prefix === 'string' ? input.prefix : '';
          const files = await github.listFiles(prefix);
          activity.push(`Listed ${files.length} files${prefix ? ' in ' + prefix : ''}`);
          results.push({ type: 'tool_result', tool_use_id: block.id, content: files.slice(0, 400).join('\n') || '(no files)' });
        } else if (block.name === 'read_file') {
          if (typeof input.path !== 'string' || input.path.includes('..')) throw new Error('A relative path is required.');
          const f = await github.readFile(input.path);
          activity.push(`Read ${input.path}`);
          results.push({ type: 'tool_result', tool_use_id: block.id, content: f ? f.content.slice(0, 60000) : `File not found: ${input.path}`, ...(f ? {} : { is_error: true }) });
        } else if (block.name === 'propose_changes') {
          const built = await buildProposal(input, (p) => github.readFile(p));
          if (built.ok) {
            proposal = built.proposal;
            proposed = true;
            activity.push(`Proposed: ${proposal.summary}`);
            results.push({ type: 'tool_result', tool_use_id: block.id, content: 'The diff is now shown to the owner, who will Approve or Reject it.' });
          } else {
            activity.push(`Proposal rejected: ${built.error}`);
            results.push({ type: 'tool_result', tool_use_id: block.id, content: built.error, is_error: true });
          }
        } else {
          results.push({ type: 'tool_result', tool_use_id: block.id, content: `Unknown tool ${block.name}`, is_error: true });
        }
      } catch (err) {
        results.push({ type: 'tool_result', tool_use_id: block.id, content: String(err.message || err), is_error: true });
      }
    }
    if (proposed) {
      return { reply: lastText || 'Here is my proposed change. Review the diff and click Approve to ship it.', proposal, activity, model, usage };
    }
    messages.push({ role: 'user', content: results });
  }
  return { reply: (lastText ? lastText + '\n\n' : '') + 'I used all my steps for this message. Ask me to continue.', proposal, activity, model, usage, timedOut: true };
}
