import { RevealType } from './entities/Question';

export const HP_PENALTIES: Record<RevealType, number> = {
  letter: 20,
  word: 40,
  phrase: 50,
};

export const INITIAL_HP = 100;
export const TOTAL_HEARTS = 5;
