# T03 — WordPickerService

## Goal
Pick one random hidden word from a `Question`'s verse, given the current revealed state.

## Contracts touched
- `src/application/services/IWordPickerService.ts` — domain interface.
- `src/application/services/WordPickerService.ts` — implementation.
- Depends on `Question.getHiddenWords(currentRevealed)` from T02.

## Steps
1. Define interface `IWordPickerService { pick(question: Question, currentRevealed: string): string }`.
2. Implement with `Math.random()` over the array returned by `question.getHiddenWords(currentRevealed)`.
3. If the array is empty, throw a typed error (`NoHiddenWordsError`) — callers (`RoundStateService`) must handle this explicitly. Do not return null.
4. Add a log: `[WordPicker] picked { target }`.

## Done when
- Interface and impl exist under `src/application/services/`.
- Throws `NoHiddenWordsError` when no hidden words remain.
- No I/O, no repository injection, pure given the inputs.
