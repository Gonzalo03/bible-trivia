import { Room } from '../entities/Room';

export interface ISupabaseRealtimeRoomSubscription {
  subscribe(roomId: string, onChange: (room: Room) => void): () => void;
}
