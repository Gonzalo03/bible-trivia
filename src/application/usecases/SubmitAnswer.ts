import { IRoomRepository } from '../../domain/repositories/IRoomRepository';
import { logger } from '../../infrastructure/logger/logger';

export interface SubmitAnswerResult {
  correct: boolean;
  newHp: number;
  finished: boolean;
  winnerId: string | null;
}

export class SubmitAnswer {
  constructor(private readonly rooms: IRoomRepository) {}

  async execute(roomId: string, playerId: string, answer: string, hpPenalty: number): Promise<SubmitAnswerResult> {
    logger.info('[SubmitAnswer] start', { roomId, playerId, answer, hpPenalty });

    const room = await this.rooms.findById(roomId);
    if (!room) {
      logger.error('[SubmitAnswer] room not found', { roomId });
      throw new Error('Sala no encontrada');
    }
    if (!room.currentQuestion) {
      logger.error('[SubmitAnswer] no current question', { roomId });
      throw new Error('No hay pregunta activa');
    }
    if (!room.isMyTurn(playerId)) {
      logger.warn('[SubmitAnswer] not player turn', { playerId, currentTurn: room.currentTurn });
      throw new Error('No es tu turno');
    }

    const correct = room.currentQuestion.checkAnswer(answer);
    logger.info('[SubmitAnswer] answer checked', { correct });

    const damage = correct ? 0 : hpPenalty;
    const { newHp, finished, winnerId } = await this.rooms.applyDamage(roomId, playerId, damage);
    logger.info('[SubmitAnswer] damage applied', { damage, newHp, finished });

    if (!finished) {
      const nextPlayer = room.getNextPlayer(playerId);
      const questionPayload = correct ? null : room.currentQuestion ? {
        id: room.currentQuestion.id,
        fullText: room.currentQuestion.fullText,
        reference: room.currentQuestion.reference,
        encryptedText: room.currentQuestion.encryptedText,
      } : null;
      await this.rooms.advanceTurn(roomId, nextPlayer, questionPayload);
      logger.info('[SubmitAnswer] turn advanced', { nextPlayer });
    }

    logger.info('[SubmitAnswer] done', { correct, newHp, finished });
    return { correct, newHp, finished, winnerId };
  }
}
