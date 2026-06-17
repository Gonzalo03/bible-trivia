import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { useGameActions } from '../hooks/useGameActions';
import { session } from '../session';
import HpBar from '../components/HpBar';
import VerseDisplay from '../components/VerseDisplay';
import MultipleChoicePanel from '../components/MultipleChoicePanel';
import ActionButton from '../components/ActionButton';
import TurnBanner from '../components/TurnBanner';
import InputDialog from '../components/InputDialog';
import { logger } from '../../infrastructure/logger/logger';

export default function GameScreen() {
  const { roomId = '' } = useParams();
  const navigate = useNavigate();
  const playerId = session.getPlayerId(roomId);
  const { room } = useRoom(roomId);
  const { loadQuestion, submitChoice, submitAnswer } = useGameActions(roomId, playerId ?? '');
  const [verseDialogOpen, setVerseDialogOpen] = useState(false);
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
  const options = room.currentOptions;
  const hasOptions = options.length > 0;
  const choiceDisabled = !isMyTurn || busy || !room.currentQuestion || !hasOptions;
  const verseDisabled = !isMyTurn || busy || !room.currentQuestion;

  const handlePickOption = async (option: string) => {
    setBusy(true);
    try {
      await submitChoice(option);
    } catch (e) {
      logger.error('[GameScreen] submitChoice failed', { error: String(e) });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitVerse = async (value: string) => {
    setBusy(true);
    try {
      await submitAnswer(value);
    } catch (e) {
      logger.error('[GameScreen] submitAnswer failed', { error: String(e) });
    } finally {
      setVerseDialogOpen(false);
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

      <main className="flex-1 flex flex-col gap-6">
        {room.currentQuestion ? (
          <VerseDisplay revealed={revealed} reference={reference} />
        ) : (
          <div className="text-center text-text-secondary py-12">Cargando versículo…</div>
        )}

        {hasOptions && (
          <MultipleChoicePanel
            options={options}
            disabled={choiceDisabled}
            onSelect={handlePickOption}
          />
        )}
      </main>

      <footer>
        <ActionButton
          label="Adivinar versículo completo"
          sublabel="−50 HP si falla"
          onClick={() => setVerseDialogOpen(true)}
          disabled={verseDisabled}
        />
      </footer>

      <InputDialog
        open={verseDialogOpen}
        title="Adivina el versículo completo"
        placeholder="escribe el versículo completo…"
        onCancel={() => setVerseDialogOpen(false)}
        onSubmit={handleSubmitVerse}
      />
    </div>
  );
}
