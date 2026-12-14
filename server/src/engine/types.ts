// The "shapes" of our data. A type describes which fields an object has.

export type PlayerId = string;

export interface Player {
  id: PlayerId;
  nickname: string;
  points: number;
  correctCount: number; // answers that scored points
  totalCorrectTimeMs: number; // total time of scoring answers (used to break ties)
}

export interface Question {
  id: string;
  correctOptionId: string; // stays on the server, never sent to players
}

export interface Answer {
  playerId: PlayerId;
  optionId: string;
  timeTakenMs: number; // measured by the server, never by the player's device
}

export interface Round {
  question: Question;
  playerIds: PlayerId[]; // who is allowed to answer this round
  answers: Answer[];
  closed: boolean;
}

export type SubmitRejection =
  | 'round_closed'
  | 'unknown_player'
  | 'already_answered'
  | 'invalid_time';

// submitAnswer returns one of two shapes. The "ok" field tells you which.
export type SubmitResult =
  | { ok: true; round: Round }
  | { ok: false; reason: SubmitRejection };

export interface RankedPlayer extends Player {
  rank: number;
}

export interface Game {
  players: Player[];
  totalQuestions: number;
  questionsResolved: number;
}