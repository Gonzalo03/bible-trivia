import { useCallback, useRef } from 'react';
import { Room } from '../../domain/entities/Room';
import { RevealType } from '../../domain/entities/Question';
import { HP_PENALTIES } from '../../domain/game-rules';
import { container } from '../../config/container';
import { logger } from '../../infrastructure/logger/logger';

export function useGameActions(roomId: string, playerId: string, roomRef: React.RefObject<Room | null>) {
  const loadingRef = useRef(false);

  const loadQuestion = useCallback(async () => {
    if (loadingRef.current) {
      logger.warn('[useGameActions] loadQuestion already in progress');
      return;
    }
    loadingRef.current = true;
    try {
      await container.loadQuestion.execute(roomId);
    } finally {
      loadingRef.current = false;
    }
  }, [roomId]);

  const revealHint = useCallback(
    async (type: RevealType, input: string): Promise<{ valid: boolean; finished?: boolean }> => {
      logger.info('[useGameActions] revealHint', { type, input });
      const result = await container.revealHint.execute(roomId, playerId, type, input);
      return { valid: result.valid, finished: result.finished };
    },
    [roomId, playerId],
  );

  const submitAnswer = useCallback(
    async (answer: string): Promise<boolean> => {
      const room = roomRef.current;
      if (!room) {
        logger.warn('[useGameActions] submitAnswer: no room in ref');
        return false;
      }
      const penalty = HP_PENALTIES.phrase;
      logger.info('[useGameActions] submitAnswer', { answer, penalty });
      const result = await container.submitAnswer.execute(roomId, playerId, answer, penalty);
      return result.correct;
    },
    [roomId, playerId, roomRef],
  );

  return { loadQuestion, revealHint, submitAnswer };
}
