// Small builders so each test stays short and readable.
// They deliberately do NOT import game.ts: tests should not depend on the code they test.
import type { Answer, Player, Question } from './types';

export const makeQuestion = (id = 'q1', correctOptionId = 'a'): Question => ({
  id,
  correctOptionId,
});

export const makeAnswer = (playerId: string, optionId: string, timeTakenMs: number): Answer => ({
  playerId,
  optionId,
  timeTakenMs,
});

// A brand-new player with zero points.
const blankPlayer = (id: string): Player => ({
  id,
  nickname: id.toUpperCase(),
  points: 0,
  correctCount: 0,
  totalCorrectTimeMs: 0,
});

export const makePlayers = (...ids: string[]): Player[] => ids.map(blankPlayer);

// A player who already has some points and time, for ranking tests.
export const withScore = (id: string, points: number, totalCorrectTimeMs: number): Player => ({
  ...blankPlayer(id),
  points,
  totalCorrectTimeMs,
});