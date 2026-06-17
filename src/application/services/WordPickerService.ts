import { Question } from '../../domain/entities/Question';
import { logger } from '../../infrastructure/logger/logger';
import { IWordPickerService } from '../../domain/services/IWordPickerService';
import { NoHiddenWordsError } from './errors/NoHiddenWordsError';

export class WordPickerService implements IWordPickerService {
  pick(question: Question, currentRevealed: string): string {
    const hidden = question.getHiddenWords(currentRevealed);
    if (hidden.length === 0) {
      throw new NoHiddenWordsError();
    }
    const target = hidden[Math.floor(Math.random() * hidden.length)];
    logger.info('[WordPicker] picked', { target });
    return target;
  }
}
