import { IRoomRepository } from '../../domain/repositories/IRoomRepository';
import { Room, GameStatus } from '../../domain/entities/Room';
import { Question } from '../../domain/entities/Question';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

function rowToRoom(row: any): Room {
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
  );
}

export class SupabaseRoomRepository implements IRoomRepository {
  async create(playerId: string, code: string): Promise<Room> {
    logger.info('[RoomRepo] create start', { playerId, code });
    const { data, error } = await supabase
      .from('rooms')
      .insert({ code, status: 'waiting', player1_id: playerId, player1_hp: 100, player2_hp: 100, current_turn: playerId })
      .select()
      .single();
    if (error || !data) {
      logger.error('[RoomRepo] create failed', { error });
      throw new Error('No se pudo crear la sala');
    }
    logger.info('[RoomRepo] create ok', { roomId: data.id, code });
    return rowToRoom(data);
  }

  async findByCode(code: string): Promise<Room | null> {
    logger.info('[RoomRepo] findByCode start', { code });
    const { data, error } = await supabase.from('rooms').select('*').eq('code', code).maybeSingle();
    if (error) {
      logger.error('[RoomRepo] findByCode error', { error });
      throw new Error(`Error buscando sala: ${error.message}`);
    }
    logger.info('[RoomRepo] findByCode result', { found: !!data, status: data?.status });
    return data ? rowToRoom(data) : null;
  }

  async findById(roomId: string): Promise<Room | null> {
    logger.info('[RoomRepo] findById start', { roomId });
    const { data, error } = await supabase.from('rooms').select('*').eq('id', roomId).maybeSingle();
    if (error) {
      logger.error('[RoomRepo] findById error', { error });
      throw new Error(`Error buscando sala: ${error.message}`);
    }
    logger.info('[RoomRepo] findById result', { found: !!data });
    return data ? rowToRoom(data) : null;
  }

  async joinAsPlayer2(roomId: string, playerId: string): Promise<Room> {
    logger.info('[RoomRepo] joinAsPlayer2 start', { roomId, playerId });
    const { data, error } = await supabase
      .from('rooms')
      .update({ player2_id: playerId, status: 'playing' })
      .eq('id', roomId)
      .select()
      .single();
    if (error || !data) {
      logger.error('[RoomRepo] joinAsPlayer2 failed', { error });
      throw new Error('No se pudo unir a la sala');
    }
    logger.info('[RoomRepo] joinAsPlayer2 ok', { roomId });
    return rowToRoom(data);
  }

  async setQuestion(roomId: string, question: Question): Promise<void> {
    logger.info('[RoomRepo] setQuestion start', { roomId, questionId: question.id });
    const payload = {
      id: question.id,
      fullText: question.fullText,
      reference: question.reference,
      encryptedText: question.encryptedText,
    };
    const { error } = await supabase
      .from('rooms')
      .update({ current_question: payload, current_revealed: question.encryptedText })
      .eq('id', roomId);
    if (error) {
      logger.error('[RoomRepo] setQuestion failed', { error });
      throw new Error('No se pudo guardar la pregunta');
    }
    logger.info('[RoomRepo] setQuestion ok');
  }

  async setRevealed(roomId: string, revealed: string): Promise<void> {
    logger.info('[RoomRepo] setRevealed start', { roomId });
    const { error } = await supabase.from('rooms').update({ current_revealed: revealed }).eq('id', roomId);
    if (error) {
      logger.error('[RoomRepo] setRevealed failed', { error });
      throw new Error('No se pudo actualizar el reveal');
    }
    logger.info('[RoomRepo] setRevealed ok');
  }

  async applyDamage(roomId: string, playerId: string, damage: number): Promise<{ newHp: number; finished: boolean; winnerId: string | null }> {
    logger.info('[RoomRepo] applyDamage start', { roomId, playerId, damage });
    const { data, error } = await supabase.rpc('apply_damage', {
      p_room_id: roomId,
      p_player_id: playerId,
      p_damage: damage,
    });
    if (error || !data?.length) {
      logger.error('[RoomRepo] applyDamage failed', { error });
      throw new Error('No se pudo aplicar el daño');
    }
    const { new_hp, finished, winner_id } = data[0];
    logger.info('[RoomRepo] applyDamage ok', { newHp: new_hp, finished });
    return { newHp: new_hp, finished, winnerId: winner_id ?? null };
  }

  async advanceTurn(roomId: string, nextPlayerId: string, currentQuestion: object | null): Promise<void> {
    logger.info('[RoomRepo] advanceTurn start', { roomId, nextPlayerId });
    const update: Record<string, unknown> = { current_turn: nextPlayerId };
    if (currentQuestion !== null) update.current_question = currentQuestion;
    logger.info('[RoomRepo] advanceTurn update', { hasQuestion: !!currentQuestion });
    const { error } = await supabase
      .from('rooms')
      .update(update)
      .eq('id', roomId);
    if (error) {
      logger.error('[RoomRepo] advanceTurn failed', { error });
      throw new Error('No se pudo avanzar el turno');
    }
    logger.info('[RoomRepo] advanceTurn ok');
  }

  subscribe(roomId: string, onChange: (room: Room) => void): () => void {
    logger.info('[RoomRepo] subscribe start', { roomId });
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes' as any,
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload: any) => {
          logger.info('[RoomRepo] realtime update received', { roomId });
          onChange(rowToRoom(payload.new));
        },
      )
      .subscribe();
    return () => {
      logger.info('[RoomRepo] unsubscribe', { roomId });
      supabase.removeChannel(channel);
    };
  }
}
