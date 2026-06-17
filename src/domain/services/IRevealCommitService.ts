import { QuestionState } from '../entities/QuestionState';

export interface IRevealCommitService {
  commit(roomId: string, revealed: string, nextState: QuestionState | null): Promise<void>;
  commitFinal(roomId: string, revealed: string, nextState: QuestionState | null, winnerId: string): Promise<void>;
}
