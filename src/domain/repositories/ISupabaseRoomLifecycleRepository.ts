import { Room, GameStatus } from '../entities/Room';

export interface ISupabaseRoomLifecycleRepository {
  create(playerId: string, code: string): Promise<Room>;
  findById(roomId: string): Promise<Room | null>;
  findByCode(code: string): Promise<Room | null>;
  setStatus(roomId: string, status: GameStatus): Promise<void>;
  joinAsPlayer2(roomId: string, playerId: string): Promise<Room>;
  declareWinner(roomId: string, winnerId: string): Promise<void>;
}
