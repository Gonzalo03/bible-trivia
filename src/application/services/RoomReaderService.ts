import { Room } from '../../domain/entities/Room';
import { ISupabaseRoomLifecycleRepository } from '../../domain/repositories/ISupabaseRoomLifecycleRepository';
import { IRoomReaderService } from '../../domain/services/IRoomReaderService';

export class RoomReaderService implements IRoomReaderService {
  constructor(private readonly rooms: ISupabaseRoomLifecycleRepository) {}

  async getRoom(roomId: string): Promise<Room> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new Error('Sala no encontrada');
    }
    return room;
  }
}
