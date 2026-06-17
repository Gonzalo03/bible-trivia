import { ISupabasePlayerInteractionsRepository } from '../../domain/repositories/ISupabasePlayerInteractionsRepository';
import { QuestionState } from '../../domain/entities/QuestionState';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

export class SupabasePlayerInteractionsRepository implements ISupabasePlayerInteractionsRepository {
  async applyDamage(
    roomId: string,
    playerId: string,
    damage: number,
  ): Promise<{ newHp: number; finished: boolean; winnerId: string | null }> {
    logger.info('[PlayerInteractionsRepo] applyDamage start', { roomId, playerId, damage });
    const { data, error } = await supabase.rpc('apply_damage', {
      p_room_id: roomId,
      p_player_id: playerId,
      p_damage: damage,
    });
    if (error || !data?.length) {
      logger.error('[PlayerInteractionsRepo] applyDamage failed', { error });
      throw new Error('No se pudo aplicar el daño');
    }
    const { new_hp, finished, winner_id } = data[0];
    logger.info('[PlayerInteractionsRepo] applyDamage ok', { roomId, newHp: new_hp, finished });
    return { newHp: new_hp, finished, winnerId: winner_id ?? null };
  }

  async advanceTurn(
    roomId: string,
    nextPlayerId: string,
    nextQuestionState: QuestionState | null,
  ): Promise<void> {
    logger.info('[PlayerInteractionsRepo] advanceTurn start', { roomId, nextPlayerId, hasState: nextQuestionState !== null });
    const { error } = await supabase
      .from('rooms')
      .update({ current_turn: nextPlayerId, current_question: nextQuestionState })
      .eq('id', roomId);
    if (error) {
      logger.error('[PlayerInteractionsRepo] advanceTurn failed', { error });
      throw new Error('No se pudo avanzar el turno');
    }
    logger.info('[PlayerInteractionsRepo] advanceTurn ok', { roomId, nextPlayerId, hasState: nextQuestionState !== null });
  }
}
