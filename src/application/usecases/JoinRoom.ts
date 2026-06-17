import { ISupabaseRoomLifecycleRepository } from '../../domain/repositories/ISupabaseRoomLifecycleRepository';
import { IPlayerRepository } from '../../domain/repositories/IPlayerRepository';
import { Room } from '../../domain/entities/Room';
import { Player } from '../../domain/entities/Player';
import { RoomCode } from '../../domain/value-objects/RoomCode';
import { logger } from '../../infrastructure/logger/logger';

export interface JoinRoomResult {
  room: Room;
  player: Player;
}

export class JoinRoom {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly rooms: ISupabaseRoomLifecycleRepository,
  ) {}

  async execute(rawCode: string, playerName: string): Promise<JoinRoomResult> {
    const code = RoomCode.normalize(rawCode);
    logger.info('[JoinRoom] start', { code, playerName });

    const existing = await this.rooms.findByCode(code);
    if (!existing) {
      logger.warn('[JoinRoom] room not found', { code });
      throw new Error(`Sala no encontrada (código: ${code})`);
    }
    if (existing.status !== 'waiting') {
      logger.warn('[JoinRoom] room not waiting', { status: existing.status });
      throw new Error(`La sala ya está en curso`);
    }

    const player = await this.players.loginAsGuest();
    const namedPlayer = new Player(player.id, playerName);
    const room = await this.rooms.joinAsPlayer2(existing.id, namedPlayer.id);
    logger.info('[JoinRoom] ok', { roomId: room.id, playerId: namedPlayer.id });
    return { room, player: namedPlayer };
  }
}
