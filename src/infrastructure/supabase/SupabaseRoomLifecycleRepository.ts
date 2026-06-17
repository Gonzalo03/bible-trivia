import { ISupabaseRoomLifecycleRepository } from '../../domain/repositories/ISupabaseRoomLifecycleRepository';
import { Room, GameStatus } from '../../domain/entities/Room';
import { Question } from '../../domain/entities/Question';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

type RoomRow = {
  id: string;
  code: string;
  status: string;
  current_turn: string;
  player1_id: string;
  player2_id: string | null;
  player1_hp: number;
  player2_hp: number;
  current_question: {
    id: string;
    fullText: string;
    reference: string;
    encryptedText: string;
    targetWord?: string;
    options?: string[];
  } | null;
  current_revealed: string | null;
  winner_id: string | null;
};

function rowToRoom(row: RoomRow): Room {
  const q = row.current_question
    ? new Question(
        row.current_question.id,
        row.current_question.fullText,
        row.current_question.reference,
        row.current_question.encryptedText,
      )
    : null;

  return new Room(
    row.id,
    row.code,
    row.status as GameStatus,
    row.current_turn,
    row.player1_id,
    row.player2_id,
    row.player1_hp,
    row.player2_hp,
    q,
    row.current_revealed ?? '',
    row.winner_id,
    row.current_question?.targetWord ?? '',
    row.current_question?.options ?? [],
  );
}

export class SupabaseRoomLifecycleRepository implements ISupabaseRoomLifecycleRepository {
  async create(playerId: string, code: string): Promise<Room> {
    logger.info('[RoomLifecycleRepo] create start', { playerId, code });
    const { data, error } = await supabase
      .from('rooms')
      .insert({ code, status: 'waiting', player1_id: playerId, player1_hp: 100, player2_hp: 100, current_turn: playerId })
      .select()
      .single();
    if (error || !data) {
      logger.error('[RoomLifecycleRepo] create failed', { error });
      throw new Error('No se pudo crear la sala');
    }
    logger.info('[RoomLifecycleRepo] create ok', { roomId: data.id, code });
    return rowToRoom(data);
  }

  async findById(roomId: string): Promise<Room | null> {
    logger.info('[RoomLifecycleRepo] findById start', { roomId });
    const { data, error } = await supabase.from('rooms').select('*').eq('id', roomId).maybeSingle();
    if (error) {
      logger.error('[RoomLifecycleRepo] findById error', { error });
      throw new Error(`Error buscando sala: ${error.message}`);
    }
    logger.info('[RoomLifecycleRepo] findById result', { found: !!data });
    return data ? rowToRoom(data) : null;
  }

  async findByCode(code: string): Promise<Room | null> {
    logger.info('[RoomLifecycleRepo] findByCode start', { code });
    const { data, error } = await supabase.from('rooms').select('*').eq('code', code).maybeSingle();
    if (error) {
      logger.error('[RoomLifecycleRepo] findByCode error', { error });
      throw new Error(`Error buscando sala: ${error.message}`);
    }
    logger.info('[RoomLifecycleRepo] findByCode result', { found: !!data, status: data?.status });
    return data ? rowToRoom(data) : null;
  }

  async setStatus(roomId: string, status: GameStatus): Promise<void> {
    logger.info('[RoomLifecycleRepo] setStatus start', { roomId, status });
    const { error } = await supabase.from('rooms').update({ status }).eq('id', roomId);
    if (error) {
      logger.error('[RoomLifecycleRepo] setStatus failed', { error });
      throw new Error('No se pudo actualizar el estado de la sala');
    }
    logger.info('[RoomLifecycleRepo] setStatus ok', { roomId, status });
  }

  async declareWinner(roomId: string, winnerId: string): Promise<void> {
    logger.info('[RoomLifecycleRepo] declareWinner start', { roomId, winnerId });
    const { error } = await supabase
      .from('rooms')
      .update({ status: 'finished', winner_id: winnerId })
      .eq('id', roomId);
    if (error) {
      logger.error('[RoomLifecycleRepo] declareWinner failed', { error });
      throw new Error('No se pudo declarar el ganador');
    }
    logger.info('[RoomLifecycleRepo] declareWinner ok');
  }

  async joinAsPlayer2(roomId: string, playerId: string): Promise<Room> {
    logger.info('[RoomLifecycleRepo] joinAsPlayer2 start', { roomId, playerId });
    const { data, error } = await supabase
      .from('rooms')
      .update({ player2_id: playerId, status: 'playing' })
      .eq('id', roomId)
      .select()
      .single();
    if (error || !data) {
      logger.error('[RoomLifecycleRepo] joinAsPlayer2 failed', { error });
      throw new Error('No se pudo unir a la sala');
    }
    logger.info('[RoomLifecycleRepo] joinAsPlayer2 ok', { roomId });
    return rowToRoom(data);
  }
}
