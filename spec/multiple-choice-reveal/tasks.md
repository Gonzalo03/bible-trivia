# Tasks — multiple-choice-reveal

Dependency order: **domain → application services → use cases → infrastructure → wiring → presentation → cleanup**. Do not skip ahead.

## Domain
- [x] T01 — Update `src/domain/game-rules.ts`: add `OPTION_COUNT = 3`, `MULTIPLE_CHOICE_PENALTY = 20`, `VERSE_GUESS_PENALTY = 50`. **Removal of `HP_PENALTIES.letter` and `HP_PENALTIES.word` deferred to T17** to keep the build green between waves.
- [x] T02 — Extend `src/domain/entities/Question.ts` with `getHiddenWords(currentRevealed: string): string[]` and `hasHiddenWords(currentRevealed: string): boolean`. Pure functions, no I/O.

## Application — services
- [x] T03 — `WordPickerService`: picks one random hidden word from a `Question` given `currentRevealed`. Throws if none. See [T03](tasks/T03-word-picker-service.md).
- [x] T04 — `DistractorService`: returns `count` random distractor words, none equal to `target`. Pulls from the question corpus. See [T04](tasks/T04-distractor-service.md). _(Added `getAll()` to `IQuestionRepository`.)_
- [x] T05 — `OptionsBuilderService`: composes target + N−1 distractors, shuffles, returns `string[]` of length `OPTION_COUNT`. Depends on `IDistractorService`.
- [x] T06 — `MultipleChoiceEvaluator`: pure domain. Given `Question`, `currentRevealed`, `target`, `picked`, returns `{ correct, revealed, target }`. On correct, computes the new `revealed` by applying the target word. No I/O.
- [x] T07 — `DamageService`: thin service that delegates to `ISupabasePlayerInteractionsRepository.applyDamage`. No HP math inside.
- [x] T08 — `TurnService`: encapsulates `passTurn(roomId, nextPlayerId, nextQuestionState)`. Delegates to the player-interactions repo. **Must coordinate the atomic write** of turn + question state — see [T08](tasks/T08-turn-service.md).
- [x] T09 — `RoundStateService`: produces the next `QuestionState` (target + options) for a given room. Composes `WordPickerService` + `OptionsBuilderService`. Exposes `startNextRound(roomId)` and `refreshTarget(roomId, currentRevealed)`. See [T09](tasks/T09-round-state-service.md).

## Application — use cases
- [x] T10 — `SubmitChoice` use case. Orchestrates: validate turn → evaluate pick → on correct write new revealed + new target/options (no HP, no turn change); on wrong apply damage + pass turn with new target/options. Injects services only — no repository. See [T10](tasks/T10-submit-choice.md). _(Introduced supporting services `RoomReaderService` + `RevealCommitService`; added `writeRevealedAndState` to `ISupabaseQuestionStateRepository`.)_

## Infrastructure — action-segmented repositories
- [x] T11 — `SupabaseRoomLifecycleRepository`: `create`, `findById`, `findByCode`, `setStatus`, `joinAsPlayer2`. Implements a new minimal domain interface.
- [x] T12 — `SupabasePlayerInteractionsRepository`: `applyDamage(roomId, playerId, damage)` via the `apply_damage` RPC; `advanceTurn(roomId, nextPlayerId, nextQuestionState)` as a single atomic UPDATE that writes both `current_turn` and `current_question`. See [T12](tasks/T12-player-interactions-repo.md).
- [x] T13 — `SupabaseQuestionStateRepository`: `writeQuestionState(roomId, state)` and `setRevealed(roomId, revealed)`. Single-row UPDATEs.
- [x] T14 — `SupabaseRealtimeRoomSubscription`: `subscribe(roomId, onChange)` returning unsubscribe. Behavior unchanged from today's `SupabaseRoomRepository.subscribe`, just lives in its own class.

## Wiring + schema
- [x] T15 — Update `src/config/container.ts`: instantiate the four new repos, the nine services, and `SubmitChoice`. `SupabaseRoomRepository` and `RevealHint` are no longer instantiated. _(Also migrated `CreateRoom`, `JoinRoom`, `LoadQuestion`, `SubmitAnswer` to depend on the new repos/services.)_
- [x] T16 — Updated `supabase/schema.sql` documenting the extended `current_question` jsonb shape: `targetWord` and `options`.

## Cleanup
- [x] T17 — Deleted `src/application/usecases/RevealHint.ts`. Removed all references. `HP_PENALTIES` removed from `game-rules.ts`.
- [x] T18 — Deleted `src/infrastructure/supabase/SupabaseRoomRepository.ts` and `src/domain/repositories/IRoomRepository.ts`. No backwards-compat shims.

## Presentation
- [x] T19 — `MultipleChoicePanel` component under `src/presentation/components/`. Receives `options`, `disabled`, `onSelect`. Disabled state covers: not-my-turn, in-flight, finished.
- [x] T20 — `useGameActions` now exposes `submitChoice(option)` and keeps `submitAnswer(verse)` for the verse-guess path. Old `revealHint` dropped; signature no longer takes `roomRef`.
- [x] T21 — `useRoom` uses `container.realtimeRoom` + `container.roomLifecycle` (subscribe-before-snapshot preserved).
- [x] T22 — `GameScreen` renders `MultipleChoicePanel` with `room.currentOptions`. The verse-guess `ActionButton` + `InputDialog` flow stays. See [T22](tasks/T22-game-screen-integration.md).
- [x] T23 — Old Letter / Word UI removed (no `ActionButton` variants kept solely for them; `ActionButton` itself stays — still used by the verse-guess button). `InputDialog` was also refactored to fix a preexisting `set-state-in-effect` lint error surfaced during T24.

## Verification
- [x] T24 — `pnpm lint` clean, `pnpm build` green (106 modules). **Browser verification pending** — manual golden path (create → join 2 tabs → play multiple rounds → 0 HP → winner screen) and realtime tick check are user-side, not done in this session.

## Note on architecture move
Service **interfaces** (the contracts) now live in `src/domain/services/`. Implementations stay in `src/application/services/`. The `repositories/` layout already followed this pattern.

---

**Status**: 24/24 tasks complete on code. Manual UI verification still owed before declaring "done" per the spec's acceptance criteria.

---

**Suggested first call**: `/develop multiple-choice-reveal T01`. Stay strict on order — T15 (container wiring) cannot run until T03–T14 are all green, and T17/T18 cannot run until everything that referenced the old code is migrated.
