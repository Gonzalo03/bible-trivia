import { logger } from '../../infrastructure/logger/logger';
import { IRevealCommitService } from '../../domain/services/IRevealCommitService';
import { IRoomReaderService } from '../../domain/services/IRoomReaderService';
import { IRoundStateService } from '../../domain/services/IRoundStateService';

export class LoadQuestion {
  constructor(
    private readonly roomReader: IRoomReaderService,
    private readonly roundState: IRoundStateService,
    private readonly revealCommit: IRevealCommitService,
  ) {}

  async execute(roomId: string): Promise<void> {
    logger.info('[LoadQuestion] start', { roomId });
    const room = await this.roomReader.getRoom(roomId);
    if (room.currentQuestion) {
      logger.info('[LoadQuestion] question already active, skipping', { roomId });
      return;
    }
    const state = await this.roundState.startNextRound();
    await this.revealCommit.commit(roomId, state.encryptedText, state);
    logger.info('[LoadQuestion] ok', { questionId: state.questionId, targetWord: state.targetWord });
  }
}
