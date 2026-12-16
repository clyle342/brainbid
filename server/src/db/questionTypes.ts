// The shapes a question takes as it travels though the system. These are used to type-check the question data at various stages of processing.

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];

export type Questionstatus = 'staging' | 'live' | 'retired';

//shape 1: how a question looks in the handwritten JSON file that is used to seed the database
export interface SeedQuestion {
  topic: string;
  difficulty: Difficulty;
  prompt: string;
  correct: string;
  wrong: [string, string, string]; //3 wrong answers
  source_url: string | null;
  source_licence: string;
}

//shape 2: how a question looks in the database
export interface DbQuestion {
  id: number;
  topic: string;
  difficulty: Difficulty;
  prompt: string;
  correct: string;
  wrong1: string;
  wrong2: string;
  wrong3: string;
  source_url: string | null;
  source_licence: string;
  status: Questionstatus;
  times_shown: number;
  times_correct: number;
}