import { Question } from './Question';

export type GameStatus = 'waiting' | 'playing' | 'finished';

export class Room {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly status: GameStatus,
    public readonly currentTurn: string,
    public readonly player1Id: string,
    public readonly player2Id: string | null,
    public readonly player1Hp: number,
    public readonly player2Hp: number,
    public readonly currentQuestion: Question | null,
    public readonly currentRevealed: string,
    public readonly winnerId: string | null,
    public readonly currentTargetWord: string = '',
    public readonly currentOptions: string[] = [],
  ) {}

  isMyTurn(playerId: string): boolean {
    return this.currentTurn === playerId;
  }

  getMyHp(playerId: string): number {
    return this.player1Id === playerId ? this.player1Hp : this.player2Hp;
  }

  getRivalHp(playerId: string): number {
    return this.player1Id === playerId ? this.player2Hp : this.player1Hp;
  }

  getNextPlayer(currentPlayerId: string): string {
    return this.player1Id === currentPlayerId ? this.player2Id! : this.player1Id;
  }

  isFinished(): boolean {
    return this.status === 'finished';
  }
}
