import { IQuestionRepository } from '../../domain/repositories/IQuestionRepository';
import { Question } from '../../domain/entities/Question';
import { supabase } from './supabaseClient';
import { logger } from '../logger/logger';

export class SupabaseQuestionRepository implements IQuestionRepository {
  async getRandom(): Promise<Question> {
    logger.info('[QuestionRepo] getRandom start');
    const { data, error } = await supabase.rpc('get_random_question');
    if (error || !data?.length) {
      logger.error('[QuestionRepo] getRandom failed', { error });
      throw new Error('No se encontraron preguntas');
    }
    const row = data[0];
    const question = Question.create(row.id, row.full_text, row.reference);
    logger.info('[QuestionRepo] getRandom ok', { id: question.id, reference: question.reference });
    return question;
  }
}
