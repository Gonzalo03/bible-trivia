import { Player } from '../entities/Player';

export interface IPlayerRepository {
  loginAsGuest(): Promise<Player>;
}
