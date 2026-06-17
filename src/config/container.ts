import { SupabasePlayerRepository } from '../infrastructure/supabase/SupabasePlayerRepository';
import { SupabaseRoomRepository } from '../infrastructure/supabase/SupabaseRoomRepository';
import { SupabaseQuestionRepository } from '../infrastructure/supabase/SupabaseQuestionRepository';
import { CreateRoom } from '../application/usecases/CreateRoom';
import { JoinRoom } from '../application/usecases/JoinRoom';
import { SubmitAnswer } from '../application/usecases/SubmitAnswer';
import { RevealHint } from '../application/usecases/RevealHint';
import { LoadQuestion } from '../application/usecases/LoadQuestion';

const playerRepo = new SupabasePlayerRepository();
const roomRepo = new SupabaseRoomRepository();
const questionRepo = new SupabaseQuestionRepository();

export const container = {
  roomRepo,
  createRoom: new CreateRoom(playerRepo, roomRepo),
  joinRoom: new JoinRoom(playerRepo, roomRepo),
  submitAnswer: new SubmitAnswer(roomRepo),
  revealHint: new RevealHint(roomRepo),
  loadQuestion: new LoadQuestion(roomRepo, questionRepo),
};
