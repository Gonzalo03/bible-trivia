import { ISupabaseRoomLifecycleRepository } from '../../domain/repositories/ISupabaseRoomLifecycleRepository';
import { IPlayerRepository } from '../../domain/repositories/IPlayerRepository';
import { Room } from '../../domain/entities/Room';
import { Player } from '../../domain/entities/Player';
import { RoomCode } from '../../domain/value-objects/RoomCode';
import { logger } from '../../infrastructure/logger/logger';

export interface CreateRoomResult {
  room: Room;
  player: Player;
}

export class CreateRoom {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly rooms: ISupabaseRoomLifecycleRepository,
  ) {}

  async execute(playerName: string): Promise<CreateRoomResult> {
    logger.info('[CreateRoom] start', { playerName });
    const player = await this.players.loginAsGuest();
    const namedPlayer = new Player(player.id, playerName);
    const code = RoomCode.generate();
    const room = await this.rooms.create(namedPlayer.id, code);
    logger.info('[CreateRoom] ok', { roomId: room.id, code: room.code, playerId: namedPlayer.id });
    return { room, player: namedPlayer };
  }
}
