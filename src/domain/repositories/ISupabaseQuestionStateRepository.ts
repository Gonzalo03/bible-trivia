import { QuestionState } from '../entities/QuestionState';

export interface ISupabaseQuestionStateRepository {
  writeQuestionState(roomId: string, state: QuestionState | null): Promise<void>;
  setRevealed(roomId: string, revealed: string): Promise<void>;
  writeRevealedAndState(roomId: string, revealed: string, state: QuestionState | null): Promise<void>;
  writeFinalReveal(roomId: string, revealed: string, state: QuestionState | null, winnerId: string): Promise<void>;
}
