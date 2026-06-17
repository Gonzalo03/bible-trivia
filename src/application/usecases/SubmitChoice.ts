import { MULTIPLE_CHOICE_PENALTY } from '../../domain/game-rules';
import { QuestionState } from '../../domain/entities/QuestionState';
import { logger } from '../../infrastructure/logger/logger';
import { IDamageService } from '../../domain/services/IDamageService';
import { IMultipleChoiceEvaluator } from '../../domain/services/IMultipleChoiceEvaluator';
import { IRevealCommitService } from '../../domain/services/IRevealCommitService';
import { IRoomReaderService } from '../../domain/services/IRoomReaderService';
import { IRoundStateService } from '../../domain/services/IRoundStateService';
import { ITurnService } from '../../domain/services/ITurnService';

export interface SubmitChoiceResult {
  correct: boolean;
  revealed: string;
  finished: boolean;
  winnerId: string | null;
}

export class SubmitChoice {
  constructor(
    private readonly roomReader: IRoomReaderService,
    private readonly roundState: IRoundStateService,
    private readonly evaluator: IMultipleChoiceEvaluator,
    private readonly damage: IDamageService,
    private readonly turn: ITurnService,
    private readonly revealCommit: IRevealCommitService,
  ) {}

  async execute(roomId: string, playerId: string, pickedOption: string): Promise<SubmitChoiceResult> {
    logger.info('[SubmitChoice] start', { roomId, playerId, picked: pickedOption });

    const room = await this.roomReader.getRoom(roomId);
    if (!room.currentQuestion) {
      logger.warn('[SubmitChoice] no current question', { roomId });
      throw new Error('No hay pregunta activa');
    }
    if (!room.isMyTurn(playerId)) {
      logger.warn('[SubmitChoice] not your turn', { playerId, currentTurn: room.currentTurn });
      throw new Error('No es tu turno');
    }

    const targetWord = room.currentTargetWord;
    if (!targetWord) {
      logger.warn('[SubmitChoice] no active target word', { roomId });
      throw new Error('No hay palabra activa');
    }

    const result = this.evaluator.evaluate(room.currentQuestion, room.currentRevealed, targetWord, pickedOption);

    if (result.correct) {
      const newRevealed = result.revealed;
      const hasMore = room.currentQuestion.hasHiddenWords(newRevealed);
      let nextState: QuestionState | null;
      if (hasMore) {
        nextState = await this.roundState.refreshTarget(roomId, newRevealed);
      } else {
        nextState = {
          questionId: room.currentQuestion.id,
          fullText: room.currentQuestion.fullText,
          reference: room.currentQuestion.reference,
          encryptedText: room.currentQuestion.encryptedText,
          targetWord: '',
          options: [],
        };
      }
      if (!hasMore) {
        await this.revealCommit.commitFinal(roomId, newRevealed, nextState, playerId);
        logger.info('[SubmitChoice] verse complete — winner declared', { roomId, winnerId: playerId });
        return { correct: true, revealed: newRevealed, finished: true, winnerId: playerId };
      }
      await this.revealCommit.commit(roomId, newRevealed, nextState);
      logger.info('[SubmitChoice] correct', { revealed: newRevealed, hasMore });
      return { correct: true, revealed: newRevealed, finished: false, winnerId: null };
    }

    const { newHp, finished, winnerId } = await this.damage.apply(roomId, playerId, MULTIPLE_CHOICE_PENALTY);
    logger.info('[SubmitChoice] wrong', { newHp, finished });
    if (finished) {
      return { correct: false, revealed: room.currentRevealed, finished: true, winnerId };
    }

    const nextPlayer = room.getNextPlayer(playerId);
    const nextState = await this.roundState.refreshTarget(roomId, room.currentRevealed);
    await this.turn.passTurn(roomId, nextPlayer, nextState);
    return { correct: false, revealed: room.currentRevealed, finished: false, winnerId: null };
  }
}
