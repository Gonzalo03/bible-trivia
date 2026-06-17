import { useCallback, useRef } from 'react';
import { container } from '../../config/container';
import { logger } from '../../infrastructure/logger/logger';

export function useGameActions(roomId: string, playerId: string) {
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

  const submitChoice = useCallback(
    async (option: string): Promise<{ correct: boolean; finished: boolean }> => {
      logger.info('[useGameActions] submitChoice', { option });
      const result = await container.submitChoice.execute(roomId, playerId, option);
      return { correct: result.correct, finished: result.finished };
    },
    [roomId, playerId],
  );

  const submitAnswer = useCallback(
    async (answer: string): Promise<boolean> => {
      logger.info('[useGameActions] submitAnswer', { answer });
      const result = await container.submitAnswer.execute(roomId, playerId, answer);
      return result.correct;
    },
    [roomId, playerId],
  );

  return { loadQuestion, submitChoice, submitAnswer };
}
