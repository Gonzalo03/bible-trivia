import { QuestionState } from '../../domain/entities/QuestionState';
import { IQuestionRepository } from '../../domain/repositories/IQuestionRepository';
import { ISupabaseRoomLifecycleRepository } from '../../domain/repositories/ISupabaseRoomLifecycleRepository';
import { logger } from '../../infrastructure/logger/logger';
import { IOptionsBuilderService } from '../../domain/services/IOptionsBuilderService';
import { IRoundStateService } from '../../domain/services/IRoundStateService';
import { IWordPickerService } from '../../domain/services/IWordPickerService';
import { OPTION_COUNT } from '../../domain/game-rules';

export class RoundStateService implements IRoundStateService {
  constructor(
    private readonly questions: IQuestionRepository,
    private readonly rooms: ISupabaseRoomLifecycleRepository,
    private readonly wordPicker: IWordPickerService,
    private readonly options: IOptionsBuilderService,
  ) {}

  async startNextRound(): Promise<QuestionState> {
    const question = await this.questions.getRandom();
    const targetWord = this.wordPicker.pick(question, question.encryptedText);
    const options = await this.options.build(targetWord, OPTION_COUNT);
    logger.info('[RoundState] startNextRound', { questionId: question.id, targetWord });
    return {
      questionId: question.id,
      fullText: question.fullText,
      reference: question.reference,
      encryptedText: question.encryptedText,
      targetWord,
      options,
    };
  }

  async refreshTarget(roomId: string, currentRevealed: string): Promise<QuestionState> {
    const room = await this.rooms.findById(roomId);
    if (!room || !room.currentQuestion) {
      throw new Error('Room or current question not found');
    }
    const question = room.currentQuestion;
    if (!question.hasHiddenWords(currentRevealed)) {
      logger.info('[RoundState] refreshTarget noHiddenWords', { roomId });
      return {
        questionId: question.id,
        fullText: question.fullText,
        reference: question.reference,
        encryptedText: question.encryptedText,
        targetWord: '',
        options: [],
      };
    }
    const targetWord = this.wordPicker.pick(question, currentRevealed);
    const options = await this.options.build(targetWord, OPTION_COUNT);
    logger.info('[RoundState] refreshTarget', { roomId, targetWord });
    return {
      questionId: question.id,
      fullText: question.fullText,
      reference: question.reference,
      encryptedText: question.encryptedText,
      targetWord,
      options,
    };
  }
}
