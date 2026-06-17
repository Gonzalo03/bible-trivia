export type RevealType = 'letter' | 'word' | 'phrase';

export class Question {
  constructor(
    public readonly id: string,
    public readonly fullText: string,
    public readonly reference: string,
    public readonly encryptedText: string,
  ) {}

  static encrypt(text: string): string {
    return text.replace(/[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/g, '_');
  }

  static create(id: string, fullText: string, reference: string): Question {
    return new Question(id, fullText, reference, Question.encrypt(fullText));
  }

  checkAnswer(answer: string): boolean {
    const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    return normalize(answer) === normalize(this.fullText);
  }

  getHiddenWords(currentRevealed: string): string[] {
    const fullWords = this.fullText.split(' ');
    const revWords = currentRevealed.split(' ');
    return fullWords.filter((_, i) => revWords[i].includes('_'));
  }

  hasHiddenWords(currentRevealed: string): boolean {
    return this.getHiddenWords(currentRevealed).length > 0;
  }

  applyReveal(type: RevealType, input: string, currentRevealed: string): { revealed: string; valid: boolean } {
    const full = this.fullText;
    const norm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    if (type === 'letter') {
      const letter = input.trim();
      if (letter.length !== 1) return { revealed: currentRevealed, valid: false };
      if (!new RegExp(letter, 'i').test(full)) return { revealed: currentRevealed, valid: false };
      let result = currentRevealed;
      for (let i = 0; i < full.length; i++) {
        if (norm(full[i]) === norm(letter) && result[i] === '_') {
          result = result.slice(0, i) + full[i] + result.slice(i + 1);
        }
      }
      return { revealed: result, valid: true };
    }

    if (type === 'word') {
      const word = input.trim();
      const fullWords = full.split(' ');
      const encWords = currentRevealed.split(' ');
      let found = false;
      for (let i = 0; i < fullWords.length; i++) {
        if (norm(fullWords[i]) === norm(word) && encWords[i].includes('_')) {
          encWords[i] = fullWords[i];
          found = true;
        }
      }
      if (!found) return { revealed: currentRevealed, valid: false };
      return { revealed: encWords.join(' '), valid: true };
    }

    const phrase = input.trim();
    const idx = full.toLowerCase().indexOf(phrase.toLowerCase());
    if (idx === -1) return { revealed: currentRevealed, valid: false };
    const result = currentRevealed.slice(0, idx) + full.slice(idx, idx + phrase.length) + currentRevealed.slice(idx + phrase.length);
    return { revealed: result, valid: true };
  }
}
