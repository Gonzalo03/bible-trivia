export interface IDamageService {
  apply(roomId: string, playerId: string, damage: number): Promise<{ newHp: number; finished: boolean; winnerId: string | null }>;
}
