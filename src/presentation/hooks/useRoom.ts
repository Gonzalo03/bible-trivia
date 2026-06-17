import { useEffect, useRef, useState } from 'react';
import { Room } from '../../domain/entities/Room';
import { container } from '../../config/container';
import { logger } from '../../infrastructure/logger/logger';

export function useRoom(roomId: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const roomRef = useRef<Room | null>(null);
  const cancelledRef = useRef(false);

  const updateRoom = (r: Room) => {
    logger.info('[useRoom] room updated', { status: r.status, turn: r.currentTurn });
    roomRef.current = r;
    setRoom(r);
  };

  useEffect(() => {
    logger.info('[useRoom] init', { roomId });
    cancelledRef.current = false;

    const handleUpdate = async (r: Room) => {
      const turnChanged = roomRef.current?.currentTurn !== r.currentTurn;
      const lostQuestion = roomRef.current?.currentQuestion && !r.currentQuestion;
      if (turnChanged || lostQuestion) {
        logger.info('[useRoom] refetching from source', { roomId, turnChanged, lostQuestion });
        const fresh = await container.roomLifecycle.findById(r.id);
        if (!cancelledRef.current) updateRoom(fresh ?? r);
      } else {
        if (!cancelledRef.current) updateRoom(r);
      }
    };

    const unsub = container.realtimeRoom.subscribe(roomId, handleUpdate);

    container.roomLifecycle.findById(roomId).then((r) => {
      if (r && !cancelledRef.current) updateRoom(r);
    });

    return () => {
      cancelledRef.current = true;
      unsub();
    };
  }, [roomId]);

  return { room, roomRef };
}
