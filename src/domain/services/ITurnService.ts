import { QuestionState } from '../entities/QuestionState';

export interface ITurnService {
  passTurn(roomId: string, nextPlayerId: string, nextQuestionState: QuestionState | null): Promise<void>;
}
