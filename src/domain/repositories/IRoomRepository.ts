import { Room } from '../entities/Room';
import { Question } from '../entities/Question';

export interface IRoomRepository {
  create(playerId: string, code: string): Promise<Room>;
  findByCode(code: string): Promise<Room | null>;
  findById(roomId: string): Promise<Room | null>;
  joinAsPlayer2(roomId: string, playerId: string): Promise<Room>;
  setQuestion(roomId: string, question: Question): Promise<void>;
  setRevealed(roomId: string, revealed: string): Promise<void>;
  applyDamage(roomId: string, playerId: string, damage: number): Promise<{ newHp: number; finished: boolean; winnerId: string | null }>;
  advanceTurn(roomId: string, nextPlayerId: string, currentQuestion: object | null): Promise<void>;
  subscribe(roomId: string, onChange: (room: Room) => void): () => void;
}
