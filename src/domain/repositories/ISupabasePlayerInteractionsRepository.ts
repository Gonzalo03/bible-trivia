import { QuestionState } from '../entities/QuestionState';

export interface ISupabasePlayerInteractionsRepository {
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
