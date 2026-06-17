import { QuestionState } from '../../domain/entities/QuestionState';
import { ISupabaseQuestionStateRepository } from '../../domain/repositories/ISupabaseQuestionStateRepository';
import { logger } from '../../infrastructure/logger/logger';
import { IRevealCommitService } from '../../domain/services/IRevealCommitService';

export class RevealCommitService implements IRevealCommitService {
  constructor(private readonly repo: ISupabaseQuestionStateRepository) {}

  async commit(roomId: string, revealed: string, nextState: QuestionState | null): Promise<void> {
    logger.info('[RevealCommit] commit', { roomId, hasNextState: !!nextState });
    return this.repo.writeRevealedAndState(roomId, revealed, nextState);
  }

  async commitFinal(roomId: string, revealed: string, nextState: QuestionState | null, winnerId: string): Promise<void> {
    logger.info('[RevealCommit] commitFinal', { roomId, winnerId });
    return this.repo.writeFinalReveal(roomId, revealed, nextState, winnerId);
  }
}
