import { IRoomRepository } from '../../domain/repositories/IRoomRepository';
import { RevealType } from '../../domain/entities/Question';
import { HP_PENALTIES } from '../../domain/game-rules';
import { logger } from '../../infrastructure/logger/logger';

export interface RevealHintResult {
  valid: boolean;
  revealed: string;
  finished?: boolean;
  winnerId?: string | null;
}

export class RevealHint {
  constructor(private readonly rooms: IRoomRepository) {}

  async execute(roomId: string, playerId: string, type: RevealType, input: string): Promise<RevealHintResult> {
    logger.info('[RevealHint] start', { roomId, playerId, type, input });

    const room = await this.rooms.findById(roomId);
    if (!room || !room.currentQuestion) {
      logger.warn('[RevealHint] no room or question', { roomId });
      return { valid: false, revealed: '' };
    }
    if (!room.isMyTurn(playerId)) {
      logger.warn('[RevealHint] not player turn', { playerId, currentTurn: room.currentTurn });
      throw new Error('No es tu turno');
    }

    const current = room.currentRevealed || room.currentQuestion.encryptedText;
    const { revealed, valid } = room.currentQuestion.applyReveal(type, input, current);

    if (!valid) {
      logger.warn('[RevealHint] input not found — applying penalty', { type, input });
      const damage = HP_PENALTIES[type];
      const { newHp, finished, winnerId } = await this.rooms.applyDamage(roomId, playerId, damage);

      if (!finished) {
        const nextPlayer = room.getNextPlayer(playerId);
        const questionPayload = room.currentQuestion ? {
          id: room.currentQuestion.id,
          fullText: room.currentQuestion.fullText,
          reference: room.currentQuestion.reference,
          encryptedText: room.currentQuestion.encryptedText,
        } : null;
        logger.info('[RevealHint] advanceTurn payload', { hasQuestion: !!questionPayload, nextPlayer });
        await this.rooms.advanceTurn(roomId, nextPlayer, questionPayload);
      }

      logger.info('[RevealHint] penalty applied', { damage, newHp, finished });
      return { valid: false, revealed: current, finished, winnerId };
    }

    await this.rooms.setRevealed(roomId, revealed);
    logger.info('[RevealHint] ok', { type, revealed });
    return { valid: true, revealed };
  }
}
