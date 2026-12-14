import type { Game, Player, PlayerId, Round } from './types';
import { QUESTIONS_PER_GAME } from './rules';
import { closeRound, resolveRound } from './round';

export function createPlayer(id: PlayerId, nickname: string): Player {
  return { id, nickname, points: 0, correctCount: 0, totalCorrectTimeMs: 0 };
}

export function createGame(players: Player[], totalQuestions: number = QUESTIONS_PER_GAME): Game {
  return { players, totalQuestions, questionsResolved: 0 };
}

// Closes the round, applies its results to the players, and counts the question as done.
export function finishRound(game: Game, round: Round): Game {
  const closed = closeRound(round);
  return {
    ...game,
    players: resolveRound(closed, game.players),
    questionsResolved: game.questionsResolved + 1,
  };
}

export function isGameOver(game: Game): boolean {
  return game.questionsResolved >= game.totalQuestions;
}