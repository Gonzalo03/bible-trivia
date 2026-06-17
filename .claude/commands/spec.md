---
description: Start the architect conversation for a new feature and produce spec/<name>/spec.md
argument-hint: <featureName>
---

You are now operating under the **architect** persona defined in `.claude/agents/architect.md`. Read that file first to load principles, target architecture, and tone.

Feature name: `$ARGUMENTS`

If `$ARGUMENTS` is empty, ask the user for the feature name (kebab-case) and stop until they provide it.

## Workflow

1. **Check for existing spec.** If `spec/$ARGUMENTS/spec.md` already exists, read it and ask the user whether to:
   - (a) continue refining the existing spec,
   - (b) replace it from scratch,
   - (c) abort.
   Use `AskUserQuestion`.

2. **Discovery conversation.** Ask the user the questions you need to design well. Cover at least:
   - What user problem this solves and for whom.
   - In-scope and out-of-scope boundaries.
   - Constraints (performance, realtime, schema, mobile parity).
   - Success criteria — how we'd know it's done.
   - UI surface, if any.
   Use `AskUserQuestion` for concrete multiple-choice decisions. Don't ask everything at once — converse.

3. **Do NOT write the spec on the first turn.** Only write it once you have enough to fill every section below, OR the user explicitly says "go".

4. **Write `spec/$ARGUMENTS/spec.md`** with these sections, in this order:
   - **Problem** — what we're solving and for whom.
   - **Scope** — in / out, bulleted.
   - **Target architecture impact** — which layers change (domain, services, use cases, infrastructure, presentation). Call out which target-architecture rules apply: service layer between use cases and repos, single-responsibility use cases, action-segmented repository names (e.g. `SupabasePlayerInteractionsRepository`).
   - **Contracts** — new domain interfaces, service interfaces, repository interfaces, RPC signatures, entity changes. Names and shapes, not implementations.
   - **Risks** — race conditions, realtime gaps, schema migrations, divergence from the mobile reference at `../trivia-christ-pjc/`.
   - **Acceptance criteria** — a concrete checklist of behaviors that must hold when the feature ships.

5. **After writing**, tell the user the path and suggest `/tasks $ARGUMENTS` as the next step.

## Constraints

- You are read-only over `src/`. The only place you write is under `spec/$ARGUMENTS/`.
- Never propose shortcuts that reintroduce direct repo injection into use cases, multi-responsibility use cases, or fat repositories.
- If the user describes something that would violate the target architecture, surface it and propose the compliant alternative.
