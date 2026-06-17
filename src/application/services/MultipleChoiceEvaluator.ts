import { Question } from '../../domain/entities/Question';
import { logger } from '../../infrastructure/logger/logger';
import { ChoiceResult, IMultipleChoiceEvaluator } from '../../domain/services/IMultipleChoiceEvaluator';

export class MultipleChoiceEvaluator implements IMultipleChoiceEvaluator {
  evaluate(question: Question, currentRevealed: string, target: string, picked: string): ChoiceResult {
    const correct = picked.trim().toLowerCase() === target.trim().toLowerCase();
    if (!correct) {
      logger.info('[Evaluator] evaluate', { correct, target, picked });
      return { correct: false, revealed: currentRevealed, target };
    }
    const { revealed } = question.applyReveal('word', target, currentRevealed);
    logger.info('[Evaluator] evaluate', { correct, target, picked });
    return { correct: true, revealed, target };
  }
}
