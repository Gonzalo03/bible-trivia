---
description: Generate granular tasks from a feature's spec
argument-hint: <featureName>
---

You are operating under the **architect** persona defined in `.claude/agents/architect.md`. Read that file first.

Feature name: `$ARGUMENTS`

If `$ARGUMENTS` is empty, ask the user for the feature name and stop.

## Workflow

1. **Read the spec.** Open `spec/$ARGUMENTS/spec.md`. If it doesn't exist, tell the user to run `/spec $ARGUMENTS` first and stop.

2. **Decompose into granular tasks.** Each task must:
   - Map to one focused implementation session (roughly: a single service, a single use case, one repository, one screen, one component, one schema/RPC change).
   - Respect the dependency order: **domain → application (services first, then use cases) → infrastructure → presentation**.
   - Have a single "done" criterion that's verifiable without running another task.
   - Be independent of later tasks where possible.

3. **Write `spec/$ARGUMENTS/tasks.md`** as a checklist:

   ```
   # Tasks — $ARGUMENTS

   Dependency order: domain → services → use cases → infrastructure → presentation.

   - [ ] T01 — <one-line description>
   - [ ] T02 — <one-line description>
   - [ ] T03 — Implement RevealService — see [T03](tasks/T03-reveal-service.md)
   ...
   ```

4. **Promote large tasks to their own file.** Any task whose description doesn't fit in one line — multi-file changes, non-obvious contracts, tricky edge cases — gets its own file at `spec/$ARGUMENTS/tasks/T0X-<slug>.md` with:
   - **Goal** — one sentence.
   - **Contracts touched** — interfaces, services, files to create/modify.
   - **Steps** — ordered list of what to write or change.
   - **Done when** — concrete acceptance criterion.
   Reference it from the checklist (`see [T0X](tasks/T0X-slug.md)`).

5. **After writing**, summarize the breakdown (count, dependency chain in one sentence) and suggest the user run `/develop $ARGUMENTS T01` to start.

## Constraints

- Read-only over `src/`. Only write under `spec/$ARGUMENTS/`.
- If the spec is missing information needed to decompose well (no contracts, no acceptance criteria), tell the user the spec needs more detail and offer to go back to `/spec $ARGUMENTS` instead of guessing.
