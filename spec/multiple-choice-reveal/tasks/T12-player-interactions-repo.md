# T12 — SupabasePlayerInteractionsRepository

## Goal
Action-segmented repository covering the two mutations that touch player state during a turn: applying damage atomically, and handing off the turn together with the next question state.

## Contracts touched
- `src/domain/repositories/ISupabasePlayerInteractionsRepository.ts` (or under `src/domain/repositories/`).
- `src/infrastructure/supabase/SupabasePlayerInteractionsRepository.ts`.
- Replaces the equivalent parts of the legacy `SupabaseRoomRepository` (which is deleted in T18).

## Interface
```ts
interface ISupabasePlayerInteractionsRepository {
  applyDamage(
    roomId: string,
    playerId: string,
    damage: number,
  ): Promise<{ newHp: number; finished: boolean; winnerId: string | null }>;

  advanceTurn(
    roomId: string,
    nextPlayerId: string,
    nextQuestionState: QuestionState | null,
  ): Promise<void>;
}
```

## Steps
1. `applyDamage` — call the existing `apply_damage` Postgres RPC. **Do not** read HP in JS and write it back. The RPC uses `FOR UPDATE` — that's the only atomic path. Return the row the RPC produces.
2. `advanceTurn` — single Supabase UPDATE on `rooms` setting both `current_turn = nextPlayerId` AND `current_question = nextQuestionState` (jsonb). One round-trip, one UPDATE, one realtime event. If `nextQuestionState` is null, set the column to null in the same UPDATE.
3. Filter the UPDATE by `id = roomId`. Do not add a `current_turn = currentPlayerId` predicate as a guard — turn validation is the use case's job, not the repo's. (Repo guard would require a read; we want the single UPDATE story.)
4. Log: `[PlayerInteractionsRepo] applyDamage ok { roomId, newHp, finished }`, `[PlayerInteractionsRepo] advanceTurn ok { roomId, nextPlayerId, hasState }`.
5. On error: log `[ERROR] [PlayerInteractionsRepo] advanceTurn failed { error }` and rethrow.

## Done when
- Interface and impl exist.
- `applyDamage` is the only HP-mutating path in the codebase. Search the repo to confirm no other path writes `player1_hp` / `player2_hp`.
- `advanceTurn` produces exactly one UPDATE statement, observable in Supabase logs as one row mutation.
- No HP math, no winner-picking, no word-picking inside the repo.

## Realtime trade-off (must surface in PR)
Because `applyDamage` (RPC) and `advanceTurn` (UPDATE) are two operations, a wrong pick produces two realtime events at the rival's client: first HP changes, then turn + question state changes. The UI must tolerate this brief inconsistency.

If the product wants a single event, the alternative is to extend the `apply_damage` RPC to also write `current_turn` and `current_question` in the same transaction. That's a real schema/DB change and is OUT of scope for this feature, but the developer should mention the trade-off in the PR description so the team can pick it up later.
