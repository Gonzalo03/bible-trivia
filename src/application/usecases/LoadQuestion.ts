import { IRoomRepository } from '../../domain/repositories/IRoomRepository';
import { IQuestionRepository } from '../../domain/repositories/IQuestionRepository';
import { logger } from '../../infrastructure/logger/logger';

export class LoadQuestion {
  constructor(
    private readonly rooms: IRoomRepository,
    private readonly questions: IQuestionRepository,
  ) {}

  async execute(roomId: string): Promise<void> {
    logger.info('[LoadQuestion] start', { roomId });
    const room = await this.rooms.findById(roomId);
    if (room?.currentQuestion) {
      logger.info('[LoadQuestion] question already active, skipping', { roomId });
      return;
    }
    const question = await this.questions.getRandom();
    await this.rooms.setQuestion(roomId, question);
    logger.info('[LoadQuestion] ok', { questionId: question.id, reference: question.reference });
  }
}
