# Feature — multiple-choice-reveal

## Problem

The current reveal mechanic asks the player to type a letter, a word, or the full verse, with three different HP penalties (−20 / −40 / −50). It demands typing accuracy on top of biblical knowledge and gives no scaffolding to a player who knows the verse but is rusty on exact wording.

We want to replace the per-turn action with a **multiple-choice word reveal**: the system picks a random hidden word from the encrypted verse and offers N options (one correct, the rest random distractors). The player picks one. Correct → the word is revealed in the verse (same progressive-reveal feel as today) and the player keeps the turn. Wrong → −20 HP and turn passes.

The existing "guess the full verse" action (−50 HP on miss) stays as a secondary path so a confident player can still gamble. **Priority for this feature is the core mechanic; the verse-guess path is not refactored.**

## Scope

### In
- New per-turn action: pick from N options to reveal one hidden word.
- Random distractor words sourced from the question corpus (simple — see Risks).
- Configurable option count `N` (default 3) via `src/domain/game-rules.ts`.
- Correct choice → word revealed, turn stays, new target word + new options picked for the next attempt.
- Wrong choice → −20 HP, turn passes, new target word + new options picked for the opponent's turn.
- Realtime: opponent sees the active player's options as the game state advances.
- Replace the current Letter / Word reveal UI with a multiple-choice UI. Remove the Letter and Word penalties from `HP_PENALTIES`.
- Introduce the **service layer** (target architecture) for the new mechanic so use cases stop injecting repositories directly.

### Out
- The "guess full verse" action keeps its current implementation. It is **not** migrated to the new service layer in this feature. Mark it as tech debt for a follow-up.
- Curated distractors per question (corpus quality work) — out of scope.
- Score / leaderboard, animations beyond what already exists, multiplayer for >2 — out.
- Game-end condition when the verse is fully revealed before any HP reaches 0 — flagged as a Risk, decided in a follow-up.

## Target architecture impact

This feature is the lever to introduce the **service layer between use cases and repositories** that the project is moving toward (see CLAUDE.md and project memory). Layers touched:

- **domain** — `Question` gains a notion of "hidden words still in `currentRevealed`". `game-rules.ts` gets `OPTION_COUNT` and the simplified penalty constant. `HP_PENALTIES.letter` and `HP_PENALTIES.word` are removed.
- **application/services (new)** — `WordPickerService`, `DistractorService`, `OptionsBuilderService`, `MultipleChoiceEvaluator`, `DamageService`, `TurnService`, `RoundStateService`. Each owns a single responsibility.
- **application/usecases** — `RevealHint` is removed. A new thin orchestrator use case (`SubmitChoice`) composes the services for one user action. `SubmitAnswer` (full verse) stays as-is for this feature.
- **infrastructure/supabase** — repositories are **split** out of `SupabaseRoomRepository` along action lines:
  - `SupabaseRoomLifecycleRepository` (create / find / status transitions)
  - `SupabasePlayerInteractionsRepository` (HP mutations via `apply_damage` RPC, turn handoff)
  - `SupabaseQuestionStateRepository` (current_question jsonb shape: word, options, revealed)
  - `SupabaseRealtimeRoomSubscription` (the realtime channel)
  The legacy `SupabaseRoomRepository` is decommissioned once the new repos are wired and `RevealHint` is gone.
- **presentation** — `ActionButton` triple becomes a `MultipleChoicePanel` with N option buttons. `useGameActions` exposes `submitChoice(optionId)`. Loading states + disable-during-flight rules apply.
- **infrastructure (schema)** — `current_question` jsonb gains `targetWord: string` and `options: string[]`. No new table or RPC.

Target rules this feature must respect:
- Use cases inject **services**, never repositories.
- Each use case has **one** responsibility.
- Repositories only persist. No HP math, winner picking, or word-picking in a repo.
- Atomic damage stays in the `apply_damage` RPC. Word + options state is written by a single update to `current_question`.
- Realtime: subscribe before snapshot (existing rule, unchanged).

## Contracts

### Domain

```ts
// src/domain/game-rules.ts
export const OPTION_COUNT = 3;
export const MULTIPLE_CHOICE_PENALTY = 20;
export const VERSE_GUESS_PENALTY = 50; // unchanged
// HP_PENALTIES.letter and HP_PENALTIES.word: removed
```

```ts
// src/domain/entities/Question.ts (additions)
class Question {
  // existing methods stay
  getHiddenWords(currentRevealed: string): string[];   // words still masked
  hasHiddenWords(currentRevealed: string): boolean;
}
```

### Application — services

```ts
// src/application/services/WordPickerService.ts
interface IWordPickerService {
  pick(question: Question, currentRevealed: string): string; // throws if none
}

// src/application/services/DistractorService.ts
interface IDistractorService {
  buildDistractors(target: string, count: number): Promise<string[]>;
}

// src/application/services/OptionsBuilderService.ts
interface IOptionsBuilderService {
  build(target: string, count: number): Promise<string[]>; // target + N-1 distractors, shuffled
}

// src/application/services/MultipleChoiceEvaluator.ts
type ChoiceResult = { correct: boolean; revealed: string; target: string };
interface IMultipleChoiceEvaluator {
  evaluate(question: Question, currentRevealed: string, target: string, picked: string): ChoiceResult;
}

// src/application/services/DamageService.ts
interface IDamageService {
  apply(roomId: string, playerId: string, damage: number): Promise<{ newHp: number; finished: boolean; winnerId?: string | null }>;
}

// src/application/services/TurnService.ts
interface ITurnService {
  passTurn(roomId: string, nextPlayerId: string, nextQuestionState: QuestionState | null): Promise<void>;
}

// src/application/services/RoundStateService.ts
type QuestionState = { questionId: string; fullText: string; reference: string; encryptedText: string; targetWord: string; options: string[]; revealed: string };
interface IRoundStateService {
  startNextRound(roomId: string): Promise<QuestionState>;            // new question + word + options
  refreshTarget(roomId: string, currentRevealed: string): Promise<QuestionState>; // new word + options, same question
}
```

### Application — use case

```ts
// src/application/usecases/SubmitChoice.ts
class SubmitChoice {
  constructor(
    private rounds: IRoundStateService,
    private evaluator: IMultipleChoiceEvaluator,
    private damage: IDamageService,
    private turns: ITurnService,
    // turn validation via service or via room snapshot — final shape decided during /tasks
  ) {}
  execute(roomId: string, playerId: string, pickedOption: string): Promise<SubmitChoiceResult>;
}
```

### Repositories (action-segmented, in `src/infrastructure/supabase/`)

```ts
ISupabaseRoomLifecycleRepository       // create, findById, setStatus
ISupabasePlayerInteractionsRepository  // applyDamage (via RPC), advanceTurn (writes turn + question state atomically)
ISupabaseQuestionStateRepository       // writeQuestionState, setRevealed
ISupabaseRealtimeRoomSubscription      // subscribe(roomId, onChange) → unsubscribe
```

### Schema

`current_question` jsonb shape grows:

```json
{
  "id": "...",
  "fullText": "...",
  "reference": "...",
  "encryptedText": "...",
  "targetWord": "...",
  "options": ["...", "...", "..."]
}
```

No SQL migration is needed (jsonb), but `supabase/schema.sql` must be updated to document the new shape and any default seed data.

### Presentation

```ts
// hook
useGameActions(): {
  submitChoice(option: string): Promise<void>;
  submitAnswer(verse: string): Promise<void>; // unchanged path
};

// component
<MultipleChoicePanel
  options={string[]}
  disabled={boolean}        // not my turn, in-flight, or finished
  onSelect={(option) => void}
/>
```

## Risks

- **Race on quick double-tap.** The user could fire two `submitChoice` calls before the first resolves. The UI must disable the panel while in-flight (existing rule), AND the `apply_damage` RPC plus the single atomic write of `current_question` must be the only mutation paths so a second click cannot apply damage twice.
- **Realtime gap on turn handoff.** When the active player loses and we update HP + turn + question state, the opponent's UI must reflect the new options before they act. The single-table-realtime model on `rooms` already covers this, but the write to `current_question` must happen in the same UPDATE as the turn handoff so the opponent never sees a half-state. Action-segmented repos must coordinate this — either via one repo call that writes both, or via a single transactional RPC. Prefer the repo call.
- **Distractor quality.** Random words from the corpus can be too short / too obvious / accidentally a synonym. Acceptable for v1 — flagged for a curated-distractor follow-up.
- **All-words-revealed termination.** If a player keeps picking correctly, the verse runs out of hidden words before anyone reaches 0 HP. Today there is no win path other than HP. This feature must at minimum detect the "no hidden words left" state and stop offering choices — concretely, the use case should not attempt to start another round on the same question. Whether to declare a winner, load a new question, or wait for `SubmitAnswer` is out of scope and noted as a follow-up.
- **Divergence from the mobile reference.** `../trivia-christ-pjc/` does NOT have this mechanic. We are forking the gameplay here. The mobile codebase stops being a reference for the per-turn loop.
- **Service-layer refactor scope.** Introducing the service layer at the same time as the gameplay change is deliberate but doubles the surface area. Tasks must enforce dependency order strictly (domain → services → use cases → infra → presentation) and avoid leaving the codebase in a half-migrated state mid-feature.

## Acceptance criteria

- [ ] `OPTION_COUNT` and `MULTIPLE_CHOICE_PENALTY` exist in `src/domain/game-rules.ts`. Old `HP_PENALTIES.letter` and `HP_PENALTIES.word` are removed.
- [ ] `Question` exposes `getHiddenWords(currentRevealed)` and `hasHiddenWords(currentRevealed)`.
- [ ] All seven services exist under `src/application/services/`, each with a domain interface and a concrete implementation, and each with a single responsibility.
- [ ] `SubmitChoice` use case exists, depends only on services (no repository injection).
- [ ] `RevealHint` is deleted. All references to it are gone.
- [ ] `SupabaseRoomRepository` is replaced by the four action-segmented repos. The legacy file is deleted.
- [ ] `current_question` jsonb contains `targetWord` and `options` whenever a round is active. `supabase/schema.sql` is updated.
- [ ] On a correct pick: the word is revealed in `currentRevealed`, the active player keeps the turn, and a new `targetWord` + `options` are written atomically in the same row update.
- [ ] On a wrong pick: HP is decremented via `apply_damage` RPC, the turn passes, and a new `targetWord` + `options` are written for the new active player. Damage applies exactly once even under concurrent clicks.
- [ ] The opponent's UI reflects the new options within one realtime tick of the handoff; no half-state is ever visible (HP updated but options not yet, or vice versa).
- [ ] The full-verse guess path (`SubmitAnswer`, `VERSE_GUESS_PENALTY`) still works exactly as today.
- [ ] `MultipleChoicePanel` shows N option buttons, disables during in-flight requests, and disables when it's not the current player's turn.
- [ ] `pnpm lint` and `pnpm build` pass. The golden path (create room → join → play several turns with correct and wrong picks → reach 0 HP) is verified in the browser.
