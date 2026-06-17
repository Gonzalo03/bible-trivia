import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { session } from '../session';
import RoomCodeDisplay from '../components/RoomCodeDisplay';

export default function RoomScreen() {
  const { roomId = '' } = useParams();
  const navigate = useNavigate();
  const { room } = useRoom(roomId);
  const playerId = session.getPlayerId(roomId);

  useEffect(() => {
    if (!playerId) navigate('/', { replace: true });
  }, [playerId, navigate]);

  useEffect(() => {
    if (room?.status === 'playing') {
      navigate(`/game/${roomId}`, { replace: true });
    }
  }, [room?.status, roomId, navigate]);

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="w-full max-w-md text-center space-y-6 flex flex-col items-center">
        <h1 className="font-serif text-3xl">Esperando al rival</h1>
        {room ? <RoomCodeDisplay code={room.code} /> : <p className="text-text-secondary">Cargando…</p>}
        <p className="text-text-secondary text-sm">
          Comparte el código. La partida arranca apenas se una el segundo jugador.
        </p>
        <button
          onClick={() => navigate('/', { replace: true })}
          className="text-sm text-text-secondary underline"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
