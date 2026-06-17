import { logger } from '../../infrastructure/logger/logger';
import { IDistractorService } from '../../domain/services/IDistractorService';
import { IOptionsBuilderService } from '../../domain/services/IOptionsBuilderService';

export class OptionsBuilderService implements IOptionsBuilderService {
  constructor(private readonly distractors: IDistractorService) {}

  async build(target: string, count: number): Promise<string[]> {
    if (count < 1) {
      throw new Error('count must be >= 1');
    }
    const distractors = await this.distractors.buildDistractors(target, count - 1);
    const combined = [target, ...distractors];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    logger.info('[OptionsBuilder] built', { target, count });
    return combined;
  }
}
