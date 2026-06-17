import { Room } from '../entities/Room';

export interface IRoomReaderService {
  getRoom(roomId: string): Promise<Room>;
}
