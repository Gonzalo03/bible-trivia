import { IPlayerRepository } from '../../domain/repositories/IPlayerRepository';
import { Player } from '../../domain/entities/Player';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

export class SupabasePlayerRepository implements IPlayerRepository {
  async loginAsGuest(): Promise<Player> {
    logger.info('[PlayerRepo] loginAsGuest start');
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      logger.error('[PlayerRepo] loginAsGuest failed', { error });
      throw new Error('No se pudo autenticar');
    }
    logger.info('[PlayerRepo] loginAsGuest ok', { userId: data.user.id });
    return new Player(data.user.id, '');
  }
}
