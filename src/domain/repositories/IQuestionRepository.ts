import { Question } from '../entities/Question';

export interface IQuestionRepository {
  getRandom(): Promise<Question>;
  getAll(): Promise<Question[]>;
}
