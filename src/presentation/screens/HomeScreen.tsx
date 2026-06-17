import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { container } from '../../config/container';
import { session } from '../session';
import { logger } from '../../infrastructure/logger/logger';

export default function HomeScreen() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim() || loading) return;
    logger.info('[HomeScreen] create', { name });
    setError(null);
    setLoading('create');
    try {
      const { room, player } = await container.createRoom.execute(name.trim());
      session.setPlayerId(room.id, player.id);
      navigate(`/room/${room.id}`);
    } catch (e) {
      logger.error('[HomeScreen] create failed', { error: String(e) });
      setError(e instanceof Error ? e.message : 'Error al crear sala');
    } finally {
      setLoading(null);
    }
  };

  const handleJoin = async () => {
    if (!name.trim() || !code.trim() || loading) return;
    logger.info('[HomeScreen] join', { name, code });
    setError(null);
    setLoading('join');
    try {
      const { room, player } = await container.joinRoom.execute(code.trim(), name.trim());
      session.setPlayerId(room.id, player.id);
      navigate(`/game/${room.id}`);
    } catch (e) {
      logger.error('[HomeScreen] join failed', { error: String(e) });
      setError(e instanceof Error ? e.message : 'Error al unirse');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <header className="text-center mb-8">
          <h1 className="font-serif text-4xl text-text-primary">Trivia Cristiana</h1>
          <p className="text-text-secondary mt-2">Adivina el versículo antes que tu rival</p>
        </header>

        <div className="bg-surface border border-border-warm rounded-lg p-6 shadow-sm space-y-4">
          <label className="block">
            <span className="text-sm font-bold text-text-warm">Tu nombre</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cómo te llamamos?"
              className="mt-1 w-full px-3 py-2 border border-border-warm rounded-md bg-background focus:outline-none focus:border-primary"
            />
          </label>

          <button
            onClick={handleCreate}
            disabled={!name.trim() || loading !== null}
            className="w-full py-3 rounded-md bg-primary text-white font-bold disabled:opacity-40"
          >
            {loading === 'create' ? 'Creando…' : 'Crear sala'}
          </button>

          <div className="flex items-center gap-3 text-text-secondary text-xs uppercase tracking-widest">
            <span className="flex-1 h-px bg-border-warm" /> o <span className="flex-1 h-px bg-border-warm" />
          </div>

          <label className="block">
            <span className="text-sm font-bold text-text-warm">Código de sala</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABCDE"
              maxLength={5}
              className="mt-1 w-full px-3 py-2 border border-border-warm rounded-md bg-background font-mono text-center tracking-[0.4em] focus:outline-none focus:border-primary"
            />
          </label>

          <button
            onClick={handleJoin}
            disabled={!name.trim() || code.trim().length < 5 || loading !== null}
            className="w-full py-3 rounded-md bg-surface border border-primary text-primary font-bold disabled:opacity-40"
          >
            {loading === 'join' ? 'Uniéndose…' : 'Unirse a sala'}
          </button>

          {error && <p className="text-danger text-sm text-center">{error}</p>}
        </div>
      </div>
    </div>
  );
}
