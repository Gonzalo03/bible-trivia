import { Question } from '../entities/Question';

export interface IWordPickerService {
  pick(question: Question, currentRevealed: string): string;
}
