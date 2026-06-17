import { ISupabasePlayerInteractionsRepository } from '../../domain/repositories/ISupabasePlayerInteractionsRepository';
import { logger } from '../../infrastructure/logger/logger';
import { IDamageService } from '../../domain/services/IDamageService';

export class DamageService implements IDamageService {
  constructor(private readonly repo: ISupabasePlayerInteractionsRepository) {}

  async apply(roomId: string, playerId: string, damage: number): Promise<{ newHp: number; finished: boolean; winnerId: string | null }> {
    logger.info('[DamageService] apply', { roomId, playerId, damage });
    return this.repo.applyDamage(roomId, playerId, damage);
  }
}
