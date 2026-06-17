import { ISupabaseRealtimeRoomSubscription } from '../../domain/repositories/ISupabaseRealtimeRoomSubscription';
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

export class SupabaseRealtimeRoomSubscription implements ISupabaseRealtimeRoomSubscription {
  subscribe(roomId: string, onChange: (room: Room) => void): () => void {
    logger.info('[RealtimeSubscription] subscribe start', { roomId });
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload: { new: RoomRow }) => {
          logger.info('[RealtimeSubscription] realtime update received', { roomId });
          onChange(rowToRoom(payload.new));
        },
      )
      .subscribe();
    return () => {
      logger.info('[RealtimeSubscription] unsubscribe', { roomId });
      supabase.removeChannel(channel);
    };
  }
}
