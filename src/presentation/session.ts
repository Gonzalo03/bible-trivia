const KEY = (roomId: string) => `trivia:playerId:${roomId}`;

export const session = {
  setPlayerId(roomId: string, playerId: string) {
    sessionStorage.setItem(KEY(roomId), playerId);
  },
  getPlayerId(roomId: string): string | null {
    return sessionStorage.getItem(KEY(roomId));
  },
};
