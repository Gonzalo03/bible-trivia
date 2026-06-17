import { SupabasePlayerRepository } from '../infrastructure/supabase/SupabasePlayerRepository';
import { SupabaseQuestionRepository } from '../infrastructure/supabase/SupabaseQuestionRepository';
import { SupabaseRoomLifecycleRepository } from '../infrastructure/supabase/SupabaseRoomLifecycleRepository';
import { SupabasePlayerInteractionsRepository } from '../infrastructure/supabase/SupabasePlayerInteractionsRepository';
import { SupabaseQuestionStateRepository } from '../infrastructure/supabase/SupabaseQuestionStateRepository';
import { SupabaseRealtimeRoomSubscription } from '../infrastructure/supabase/SupabaseRealtimeRoomSubscription';

import { DistractorService } from '../application/services/DistractorService';
import { WordPickerService } from '../application/services/WordPickerService';
import { OptionsBuilderService } from '../application/services/OptionsBuilderService';
import { MultipleChoiceEvaluator } from '../application/services/MultipleChoiceEvaluator';
import { DamageService } from '../application/services/DamageService';
import { TurnService } from '../application/services/TurnService';
import { RoundStateService } from '../application/services/RoundStateService';
import { RoomReaderService } from '../application/services/RoomReaderService';
import { RevealCommitService } from '../application/services/RevealCommitService';

import { CreateRoom } from '../application/usecases/CreateRoom';
import { JoinRoom } from '../application/usecases/JoinRoom';
import { LoadQuestion } from '../application/usecases/LoadQuestion';
import { SubmitAnswer } from '../application/usecases/SubmitAnswer';
import { SubmitChoice } from '../application/usecases/SubmitChoice';

const playerRepo = new SupabasePlayerRepository();
const questionRepo = new SupabaseQuestionRepository();
const roomLifecycleRepo = new SupabaseRoomLifecycleRepository();
const playerInteractionsRepo = new SupabasePlayerInteractionsRepository();
const questionStateRepo = new SupabaseQuestionStateRepository();
const realtimeRoomSub = new SupabaseRealtimeRoomSubscription();

const distractorService = new DistractorService(questionRepo);
const wordPickerService = new WordPickerService();
const optionsBuilderService = new OptionsBuilderService(distractorService);
const multipleChoiceEvaluator = new MultipleChoiceEvaluator();
const damageService = new DamageService(playerInteractionsRepo);
const turnService = new TurnService(playerInteractionsRepo);
const roundStateService = new RoundStateService(questionRepo, roomLifecycleRepo, wordPickerService, optionsBuilderService);
const roomReaderService = new RoomReaderService(roomLifecycleRepo);
const revealCommitService = new RevealCommitService(questionStateRepo);

export const container = {
  roomLifecycle: roomLifecycleRepo,
  realtimeRoom: realtimeRoomSub,
  createRoom: new CreateRoom(playerRepo, roomLifecycleRepo),
  joinRoom: new JoinRoom(playerRepo, roomLifecycleRepo),
  loadQuestion: new LoadQuestion(roomReaderService, roundStateService, revealCommitService),
  submitAnswer: new SubmitAnswer(roomReaderService, roundStateService, damageService, turnService),
  submitChoice: new SubmitChoice(
    roomReaderService,
    roundStateService,
    multipleChoiceEvaluator,
    damageService,
    turnService,
    revealCommitService,
  ),
};
