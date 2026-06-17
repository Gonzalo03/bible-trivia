# T09 — RoundStateService

## Goal
Produce the next `QuestionState` (target word + options) for a room. Used in two situations:
1. A new question is loaded and we need an initial target + options.
2. A pick was resolved and the active player (whoever it now is) needs a fresh target + options on the same question.

## Contracts touched
- `src/application/services/IRoundStateService.ts`.
- `src/application/services/RoundStateService.ts`.
- Type: `QuestionState = { questionId, fullText, reference, encryptedText, targetWord, options, revealed }`.
- Depends on `IWordPickerService` (T03), `IOptionsBuilderService` (T05), `IQuestionRepository.getRandomQuestion()` for `startNextRound`, and a way to read the current room state for `refreshTarget` (probably `ISupabaseRoomLifecycleRepository.findById`).

## Steps
1. Define the interface:
   ```ts
   interface IRoundStateService {
     startNextRound(roomId: string): Promise<QuestionState>;
     refreshTarget(roomId: string, currentRevealed: string): Promise<QuestionState>;
   }
   ```
2. `startNextRound`:
   - Load a random question via `IQuestionRepository.getRandomQuestion()`.
   - Build `encryptedText` (existing `Question` logic).
   - Pick a target word from the fresh encrypted text via `WordPickerService`.
   - Build options via `OptionsBuilderService` (target + N−1 distractors, shuffled).
   - Return the assembled `QuestionState`. `revealed` = `encryptedText` initially.
3. `refreshTarget`:
   - Load the current question from the room (via lifecycle repo `findById`).
   - If `!question.hasHiddenWords(currentRevealed)`: do NOT pick a new word. Return a `QuestionState` with `targetWord: ''` and `options: []` and let the caller (`SubmitChoice`) decide what to do. This is the "all-words-revealed" edge case flagged in the spec.
   - Otherwise: pick target via `WordPickerService.pick(question, currentRevealed)`, build options via `OptionsBuilderService`, return the new `QuestionState` (same question, new target, new options, current `revealed`).
4. `RoundStateService` does NOT write to the database. Writing is the use case's job (it composes `IRoundStateService` output with `IDamageService`/`ITurnService`/`ISupabaseQuestionStateRepository`).
5. Log: `[RoundState] startNextRound`, `[RoundState] refreshTarget { hasHiddenWords }`.

## Done when
- Interface and impl exist.
- `startNextRound` returns a fully formed `QuestionState`.
- `refreshTarget` handles the "no hidden words left" case by returning an empty target/options without throwing.
- No DB writes inside the service.
- Depends only on other services and read-only repositories.
