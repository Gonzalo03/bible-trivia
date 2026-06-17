# T10 — SubmitChoice use case

## Goal
The single user-intent for the new mechanic: "I picked option X". Orchestrates evaluation, damage (if wrong), turn handoff (if wrong), and next round state (always, unless the verse just finished).

## Contracts touched
- `src/application/usecases/SubmitChoice.ts`.
- Depends ONLY on services. **No repository injection.**
  - `IRoundStateService` (T09)
  - `IMultipleChoiceEvaluator` (T06)
  - `IDamageService` (T07)
  - `ITurnService` (T08)
  - `ISupabaseQuestionStateRepository` for the correct-pick path (or wrap it in a small service if the use case ends up touching a repo — decide during implementation, but the architectural rule is "no repos in use cases"; if you reach for one, add a service first).
  - Turn validation: depends on `Room.isMyTurn(playerId)` from a domain entity. The use case loads the current room via a small read-only path — either through `IRoundStateService` or a dedicated `IRoomReader` service. Decide and surface in the PR.

## Result type
```ts
type SubmitChoiceResult = {
  correct: boolean;
  revealed: string;
  finished?: boolean;
  winnerId?: string | null;
};
```

## Steps
1. Validate turn. If `!room.isMyTurn(playerId)`, throw `Error('No es tu turno')`. Log `[SubmitChoice] not your turn`.
2. Load the current `targetWord` and verify the picked option is one of the room's `current_question.options`. If not, throw — the UI should never let this happen, but the use case is the boundary.
3. Evaluate via `MultipleChoiceEvaluator.evaluate(question, currentRevealed, target, picked)`.

### Correct path
4a. Compute next `QuestionState`:
   - If `question.hasHiddenWords(newRevealed)`: call `RoundStateService.refreshTarget(roomId, newRevealed)`.
   - If not: build a `QuestionState` with `targetWord: ''`, `options: []`, `revealed: newRevealed`. The room is now "no more words to pick" — flagged for a follow-up to decide ending behavior.
4b. Write the new revealed + new target/options in a single update via `ISupabaseQuestionStateRepository.writeQuestionState(roomId, nextState)`. Turn does NOT change.
4c. Return `{ correct: true, revealed: newRevealed, finished: false }`.

### Wrong path
5a. Apply damage via `DamageService.apply(roomId, playerId, MULTIPLE_CHOICE_PENALTY)` → `{ newHp, finished, winnerId }`.
5b. If `finished`: return `{ correct: false, revealed: currentRevealed, finished: true, winnerId }`. Do NOT pass turn — game is over.
5c. Otherwise: compute next active player (`room.getNextPlayer(playerId)`), build next `QuestionState` via `RoundStateService.refreshTarget(roomId, currentRevealed)` (revealed does not change on a wrong pick), then call `TurnService.passTurn(roomId, nextPlayerId, nextQuestionState)`.
5d. Return `{ correct: false, revealed: currentRevealed, finished: false }`.

## Logs
- `[SubmitChoice] start { roomId, playerId, picked }`
- `[SubmitChoice] correct { revealed }` / `[SubmitChoice] wrong { newHp, finished }`
- `[SubmitChoice] not your turn` / `[SubmitChoice] invalid option`

## Done when
- Use case file exists with only service dependencies.
- All four paths (correct + more words, correct + no words left, wrong + alive, wrong + finished) are reachable and tested by hand.
- No `IRoomRepository` import (the old fat one is being removed anyway).
- No HP math, no word picking, no option building inside the use case — only orchestration.

## Note for the developer
This use case is the test of the target architecture for this feature. If you find yourself wanting to inject a repository "just for this one read", stop and add a thin reader service instead. That's the muscle this refactor is building.
