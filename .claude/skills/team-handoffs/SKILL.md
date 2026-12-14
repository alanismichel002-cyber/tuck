---
name: team-handoffs
description: How the Tuck team plans work in waves, runs experts in parallel, hands results between them and reviews each other. Use when coordinating more than one expert.
---

# Team hand-offs

1. **Plan in waves.** Write a table: wave, expert, input, output. An expert goes in the earliest wave whose inputs exist.
2. **Run a wave in parallel.** Launch every expert in the wave at the same time (one message, several Agent calls).
3. **Hand-offs go through the orchestrator.** An expert's output is summarised and passed to the next expert by the orchestrator, with file paths.
4. **Peer review.** Every change is reviewed by a different expert: security-engineer for auth, secrets, functions and SQL; qa-engineer for logic; ux-designer-apple-hig for flows; ui-designer-apple-liquid-glass for visuals.
5. **Decisions for the owner** are collected in one list at the end, never scattered.

Report template:
```
Wave 1 (parallel): A did X; B did Y
Hand-offs: A -> orchestrator -> C (file list)
Reviews: security reviewed netlify/functions/*: 2 fixes
Decisions for you: 1) ... 2) ...
```
