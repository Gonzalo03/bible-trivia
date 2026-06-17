import { QuestionState } from '../../domain/entities/QuestionState';
import { ISupabasePlayerInteractionsRepository } from '../../domain/repositories/ISupabasePlayerInteractionsRepository';
import { logger } from '../../infrastructure/logger/logger';
import { ITurnService } from '../../domain/services/ITurnService';

export class TurnService implements ITurnService {
  constructor(private readonly repo: ISupabasePlayerInteractionsRepository) {}

  async passTurn(roomId: string, nextPlayerId: string, nextQuestionState: QuestionState | null): Promise<void> {
    logger.info('[TurnService] passTurn', { roomId, nextPlayerId, hasQuestionState: !!nextQuestionState });
    return this.repo.advanceTurn(roomId, nextPlayerId, nextQuestionState);
  }
}
