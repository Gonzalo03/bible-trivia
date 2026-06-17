import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { useGameActions } from '../hooks/useGameActions';
import { session } from '../session';
import { HP_PENALTIES } from '../../domain/game-rules';
import { RevealType } from '../../domain/entities/Question';
import HpBar from '../components/HpBar';
import VerseDisplay from '../components/VerseDisplay';
import ActionButton from '../components/ActionButton';
import TurnBanner from '../components/TurnBanner';
import InputDialog from '../components/InputDialog';
import { logger } from '../../infrastructure/logger/logger';

type Action = { kind: 'letter' } | { kind: 'word' } | { kind: 'phrase' };

const TITLES: Record<RevealType, string> = {
  letter: 'Adivina una letra',
  word: 'Adivina una palabra',
  phrase: 'Adivina el versículo completo',
};

const PLACEHOLDERS: Record<RevealType, string> = {
  letter: 'a',
  word: 'palabra',
  phrase: 'escribe el versículo completo…',
};

export default function GameScreen() {
  const { roomId = '' } = useParams();
  const navigate = useNavigate();
  const playerId = session.getPlayerId(roomId);
  const { room, roomRef } = useRoom(roomId);
  const { loadQuestion, revealHint, submitAnswer } = useGameActions(roomId, playerId ?? '', roomRef);
  const [pending, setPending] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!playerId) navigate('/', { replace: true });
  }, [playerId, navigate]);

  useEffect(() => {
    if (room?.status === 'playing' && !room.currentQuestion && room.isMyTurn(playerId ?? '')) {
      loadQuestion();
    }
  }, [room?.status, room?.currentQuestion, room, playerId, loadQuestion]);

  if (!playerId || !room) {
    return <div className="min-h-full flex items-center justify-center text-text-secondary">Cargando partida…</div>;
  }

  if (room.isFinished()) {
    const won = room.winnerId === playerId;
    return (
      <div className="min-h-full flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <h1 className={`font-serif text-5xl ${won ? 'text-success' : 'text-danger'}`}>
            {won ? 'Victoria' : 'Derrota'}
          </h1>
          {room.currentQuestion && (
            <p className="font-mono text-text-warm max-w-lg">
              «{room.currentQuestion.fullText}» — {room.currentQuestion.reference}
            </p>
          )}
          <button
            onClick={() => navigate('/', { replace: true })}
            className="px-5 py-3 rounded-md bg-primary text-white font-bold"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const isMyTurn = room.isMyTurn(playerId);
  const revealed = room.currentRevealed || room.currentQuestion?.encryptedText || '…';
  const reference = room.currentQuestion?.reference ?? '';

  const handleSubmit = async (value: string) => {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.kind === 'phrase') {
        await submitAnswer(value);
      } else {
        await revealHint(pending.kind, value);
      }
    } catch (e) {
      logger.error('[GameScreen] action failed', { error: String(e) });
    } finally {
      setPending(null);
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col p-4 sm:p-6 gap-6 max-w-3xl mx-auto w-full">
      <header className="flex items-center justify-between">
        <HpBar label="Tú" hp={room.getMyHp(playerId)} />
        <TurnBanner isMyTurn={isMyTurn} />
        <HpBar label="Rival" hp={room.getRivalHp(playerId)} align="right" />
      </header>

      <main className="flex-1">
        {room.currentQuestion ? (
          <VerseDisplay revealed={revealed} reference={reference} />
        ) : (
          <div className="text-center text-text-secondary py-12">Cargando versículo…</div>
        )}
      </main>

      <footer className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ActionButton
          label="Letra"
          sublabel={`−${HP_PENALTIES.letter} HP si falla`}
          onClick={() => setPending({ kind: 'letter' })}
          disabled={!isMyTurn || busy || !room.currentQuestion}
          variant="secondary"
        />
        <ActionButton
          label="Palabra"
          sublabel={`−${HP_PENALTIES.word} HP si falla`}
          onClick={() => setPending({ kind: 'word' })}
          disabled={!isMyTurn || busy || !room.currentQuestion}
          variant="secondary"
        />
        <ActionButton
          label="Versículo"
          sublabel={`−${HP_PENALTIES.phrase} HP si falla`}
          onClick={() => setPending({ kind: 'phrase' })}
          disabled={!isMyTurn || busy || !room.currentQuestion}
        />
      </footer>

      <InputDialog
        open={pending !== null}
        title={pending ? TITLES[pending.kind] : ''}
        placeholder={pending ? PLACEHOLDERS[pending.kind] : ''}
        maxLength={pending?.kind === 'letter' ? 1 : undefined}
        onCancel={() => setPending(null)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
