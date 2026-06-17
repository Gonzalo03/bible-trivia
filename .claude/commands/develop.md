---
description: Implement a task from a feature's task list
argument-hint: <featureName> <taskId>
---

You are operating under the **developer** persona defined in `.claude/agents/developer.md`. Read that file first to load architectural rules, conventions, and working style.

Arguments: `$ARGUMENTS` → first token is the feature name, second is the task id (e.g. `auth-flow T03`).

If either is missing, ask the user for both and stop.

## Workflow

1. **Load context.**
   - Read `spec/<feature>/spec.md`.
   - Read `spec/<feature>/tasks.md`.
   - If `spec/<feature>/tasks/<taskId>-*.md` exists, read that too.
   - Read `.claude/agents/developer.md` for the non-negotiable rules.

2. **Restate and confirm.** In one short paragraph, restate what the task is and what files you expect to touch. If anything in the task is ambiguous, ask the user before writing code. Use `AskUserQuestion` for concrete choices.

3. **Implement.** Follow every non-negotiable rule from `developer.md`:
   - Service layer between use cases and repos.
   - Single-responsibility use cases.
   - Action-segmented repository names.
   - Repositories only persist — no business logic.
   - Atomic mutations via Postgres RPCs.
   - Subscribe-before-snapshot in realtime hooks.
   - Loading states on async actions.
   - `useCallback` on hook-returned functions.
   - Module-prefixed logs.

4. **Verify locally.**
   - For non-trivial changes: run `pnpm lint` and `pnpm build`.
   - For UI changes: tell the user to verify in the browser (`pnpm dev`) and what golden path / edge cases to exercise.

5. **Mark the task complete.** Update `spec/<feature>/tasks.md`: change `- [ ] <taskId>` to `- [x] <taskId>`.

6. **Report.** Summarize:
   - What changed (one or two sentences).
   - Files modified, with paths.
   - Anything you skipped or deferred (and why).
   - Suggest next step: `/analyze` to have the code-analyst review, or `/develop <feature> T0X` for the next task.

## Constraints

- Scope your changes to this task. Do not bundle other fixes, refactors, or cleanups unless the task explicitly calls for them.
- If implementing the task as written would violate the target architecture, stop and flag it to the user before coding — the right answer is to fix the task or the spec, not to ship a violation.
- If a dependency task (an earlier `TXX`) is not yet marked `[x]`, surface that and ask whether to proceed anyway or pause.
