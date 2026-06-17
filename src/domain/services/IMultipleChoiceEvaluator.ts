import { Question } from '../entities/Question';

export type ChoiceResult = {
  correct: boolean;
  revealed: string;
  target: string;
};

export interface IMultipleChoiceEvaluator {
  evaluate(question: Question, currentRevealed: string, target: string, picked: string): ChoiceResult;
}
