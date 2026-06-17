import { QuestionState } from '../entities/QuestionState';

export interface IRoundStateService {
  startNextRound(): Promise<QuestionState>;
  refreshTarget(roomId: string, currentRevealed: string): Promise<QuestionState>;
}
