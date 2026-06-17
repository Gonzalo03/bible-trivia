import { VERSE_GUESS_PENALTY } from '../../domain/game-rules';
import { logger } from '../../infrastructure/logger/logger';
import { IDamageService } from '../../domain/services/IDamageService';
import { IRoomReaderService } from '../../domain/services/IRoomReaderService';
import { IRoundStateService } from '../../domain/services/IRoundStateService';
import { ITurnService } from '../../domain/services/ITurnService';

export interface SubmitAnswerResult {
  correct: boolean;
  newHp: number;
  finished: boolean;
  winnerId: string | null;
}

export class SubmitAnswer {
  constructor(
    private readonly roomReader: IRoomReaderService,
    private readonly roundState: IRoundStateService,
    private readonly damage: IDamageService,
    private readonly turn: ITurnService,
  ) {}

  async execute(roomId: string, playerId: string, answer: string): Promise<SubmitAnswerResult> {
    logger.info('[SubmitAnswer] start', { roomId, playerId });

    const room = await this.roomReader.getRoom(roomId);
    if (!room.currentQuestion) {
      throw new Error('No hay pregunta activa');
    }
    if (!room.isMyTurn(playerId)) {
      throw new Error('No es tu turno');
    }

    const correct = room.currentQuestion.checkAnswer(answer);
    logger.info('[SubmitAnswer] answer checked', { correct });

    const penalty = correct ? 0 : VERSE_GUESS_PENALTY;
    const { newHp, finished, winnerId } = await this.damage.apply(roomId, playerId, penalty);

    if (finished) {
      return { correct, newHp, finished, winnerId };
    }

    const nextPlayer = room.getNextPlayer(playerId);
    const nextState = correct ? null : await this.roundState.refreshTarget(roomId, room.currentRevealed);
    await this.turn.passTurn(roomId, nextPlayer, nextState);

    return { correct, newHp, finished, winnerId };
  }
}
