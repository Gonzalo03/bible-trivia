const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export class RoomCode {
  static generate(): string {
    return Array.from({ length: 5 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
  }

  static normalize(code: string): string {
    return code.trim().toUpperCase();
  }
}
