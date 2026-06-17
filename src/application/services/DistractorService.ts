import { IQuestionRepository } from '../../domain/repositories/IQuestionRepository';
import { logger } from '../../infrastructure/logger/logger';
import { IDistractorService } from '../../domain/services/IDistractorService';

export class DistractorService implements IDistractorService {
  private pool: string[] | null = null;

  constructor(private readonly questionRepo: IQuestionRepository) {}

  private async loadPool(): Promise<string[]> {
    if (this.pool !== null) return this.pool;

    const questions = await this.questionRepo.getAll();
    const wordSet = new Set<string>();

    for (const q of questions) {
      for (const token of q.fullText.split(/\s+/)) {
        const word = token.replace(/^[^a-záéíóúüñA-ZÁÉÍÓÚÜÑA-Za-z]+|[^a-záéíóúüñA-ZÁÉÍÓÚÜÑA-Za-z]+$/g, '').toLowerCase();
        if (word.length > 0) wordSet.add(word);
      }
    }

    this.pool = Array.from(wordSet);
    logger.info('[Distractor] pool loaded', { size: this.pool.length });
    return this.pool;
  }

  async buildDistractors(target: string, count: number): Promise<string[]> {
    const pool = await this.loadPool();
    const normalizedTarget = target.toLowerCase();
    const filtered = pool.filter((w) => w !== normalizedTarget);

    if (filtered.length < count) {
      throw new Error('Distractor pool too small');
    }

    const shuffled = filtered.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    logger.info('[Distractor] built', { target, count });
    return shuffled.slice(0, count);
  }
}
