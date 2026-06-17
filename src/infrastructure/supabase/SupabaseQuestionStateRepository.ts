import { ISupabaseQuestionStateRepository } from '../../domain/repositories/ISupabaseQuestionStateRepository';
import { QuestionState } from '../../domain/entities/QuestionState';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

export class SupabaseQuestionStateRepository implements ISupabaseQuestionStateRepository {
  async writeQuestionState(roomId: string, state: QuestionState | null): Promise<void> {
    logger.info('[QuestionStateRepo] writeQuestionState start', { roomId, questionId: state?.questionId ?? null });
    const { error } = await supabase
      .from('rooms')
      .update({ current_question: state })
      .eq('id', roomId);
    if (error) {
      logger.error('[QuestionStateRepo] writeQuestionState failed', { error });
      throw new Error('No se pudo guardar el estado de la pregunta');
    }
    logger.info('[QuestionStateRepo] writeQuestionState ok');
  }

  async setRevealed(roomId: string, revealed: string): Promise<void> {
    logger.info('[QuestionStateRepo] setRevealed start', { roomId });
    const { error } = await supabase
      .from('rooms')
      .update({ current_revealed: revealed })
      .eq('id', roomId);
    if (error) {
      logger.error('[QuestionStateRepo] setRevealed failed', { error });
      throw new Error('No se pudo actualizar el reveal');
    }
    logger.info('[QuestionStateRepo] setRevealed ok');
  }

  async writeRevealedAndState(roomId: string, revealed: string, state: QuestionState | null): Promise<void> {
    logger.info('[QuestionStateRepo] writeRevealedAndState start', { roomId, questionId: state?.questionId ?? null });
    const { error } = await supabase
      .from('rooms')
      .update({ current_revealed: revealed, current_question: state })
      .eq('id', roomId);
    if (error) {
      logger.error('[QuestionStateRepo] writeRevealedAndState failed', { error });
      throw new Error('No se pudo guardar el reveal y el estado');
    }
    logger.info('[QuestionStateRepo] writeRevealedAndState ok');
  }

  async writeFinalReveal(roomId: string, revealed: string, state: QuestionState | null, winnerId: string): Promise<void> {
    logger.info('[QuestionStateRepo] writeFinalReveal start', { roomId, winnerId });
    const { error } = await supabase
      .from('rooms')
      .update({ current_revealed: revealed, current_question: state, status: 'finished', winner_id: winnerId })
      .eq('id', roomId);
    if (error) {
      logger.error('[QuestionStateRepo] writeFinalReveal failed', { error });
      throw new Error('No se pudo cerrar la partida');
    }
    logger.info('[QuestionStateRepo] writeFinalReveal ok');
  }
}
