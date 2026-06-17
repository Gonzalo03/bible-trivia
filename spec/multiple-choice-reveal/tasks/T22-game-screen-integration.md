# T22 — GameScreen integration

## Goal
Wire the new mechanic into `GameScreen` end-to-end: render `MultipleChoicePanel` with the current options from realtime state, call `submitChoice` from `useGameActions`, keep the existing verse-guess button working.

## Contracts touched
- `src/presentation/screens/GameScreen.tsx`.
- `src/presentation/hooks/useGameActions.ts` (modified in T20).
- `src/presentation/hooks/useRoom.ts` (modified in T21).
- `src/presentation/components/MultipleChoicePanel.tsx` (new in T19).
- The existing `VerseDisplay`, `HpBar`, `TurnBanner`, `RoomCodeDisplay`, `InputDialog` — unchanged.

## Steps
1. Read `useRoom(roomId)` for the room snapshot. Pull `current_question.options`, `current_question.targetWord` (only for debug / dev mode — never render it to the UI), `current_revealed`, `current_turn`, HPs, `winner_id`, `status`.
2. Compute `isMyTurn` from `current_turn` vs the local `playerId` from `session.ts`.
3. Render layout:
   - `HpBar` for both players.
   - `TurnBanner` showing whose turn.
   - `VerseDisplay` with `current_revealed`.
   - `MultipleChoicePanel` with `options`, `disabled = !isMyTurn || isInFlight || status === 'finished'`, and an `onSelect` that calls `submitChoice`.
   - Keep the existing "Guess full verse" trigger that opens `InputDialog` and calls `submitAnswer`. Place it visually as a secondary action.
4. `isInFlight` state: a local `useState<boolean>` flipped to true around the `submitChoice` / `submitAnswer` call. Disable triggers while true.
5. On `status === 'finished'`: render the winner banner (existing behavior) and hide both action surfaces.
6. Logging: `[GameScreen] submitChoice { option }`, `[GameScreen] choice result { correct, finished }`.

## Done when
- `GameScreen` renders `MultipleChoicePanel` instead of the old Letter/Word `ActionButton`s.
- The verse-guess flow still works untouched.
- Buttons disable correctly under: not-my-turn, in-flight, finished.
- The opponent sees the new options within one realtime tick of a correct or wrong pick (verified in two browser tabs).
- No reference to `RevealHint` remains.
