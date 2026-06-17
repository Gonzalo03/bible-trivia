# T08 — TurnService

## Goal
Encapsulate the turn handoff. On a wrong pick, the active player loses the turn AND the next active player must immediately see a new target word + new options. The two writes must land in a single Postgres UPDATE so realtime never publishes a half-state.

## Contracts touched
- `src/application/services/ITurnService.ts`.
- `src/application/services/TurnService.ts`.
- `ISupabasePlayerInteractionsRepository.advanceTurn(roomId, nextPlayerId, nextQuestionState)` — see [T12](T12-player-interactions-repo.md). T08 depends on T12's signature.

## Steps
1. Define `ITurnService { passTurn(roomId: string, nextPlayerId: string, nextQuestionState: QuestionState | null): Promise<void> }`.
2. Implement by delegating to `playerInteractions.advanceTurn(...)`. **No logic inside TurnService beyond delegation.** The atomic-write guarantee is the repo's job (T12).
3. If `nextQuestionState` is null (no question to load — edge case, e.g. all words revealed), still call the repo so it can set turn + null out the question state in one UPDATE.
4. Log: `[TurnService] passTurn { roomId, nextPlayerId, hasQuestionState }`.

## Done when
- Interface and impl exist.
- TurnService does not import any repository other than `ISupabasePlayerInteractionsRepository`.
- TurnService does not touch HP, does not pick words, does not build options.
- One call to TurnService results in one repo call and (downstream) one Postgres UPDATE.

## Note for the developer
This task is **trivial in code** but the contract it implies is what makes the realtime story sound. If T12 ends up needing two UPDATEs to coordinate HP + turn + question state, raise it before merging — the design assumes HP is applied via the `apply_damage` RPC first, then `advanceTurn` lands turn + question state as one UPDATE. The realtime listener will fire twice (once for HP, once for turn+options), and the UI must tolerate the brief HP-changed-but-turn-not-yet state for one tick. If that's unacceptable, the design becomes: extend `apply_damage` into a richer RPC that also writes turn + question state. Surface this trade-off in the implementation PR.
