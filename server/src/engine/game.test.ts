import { describe, it, expect } from 'vitest';
import { createGame, finishRound, isGameOver } from './game';
import { startRound, submitAnswer } from './round';
import { rankPlayers } from './ranking';
import { makeAnswer, makePlayers, makeQuestion } from './testHelpers';
import type { Game, Round } from './types';

function answered(round: Round, playerId: string, optionId: string, ms: number): Round {
  const result = submitAnswer(round, makeAnswer(playerId, optionId, ms));
  if (!result.ok) throw new Error('unexpected rejection: ' + result.reason);
  return result.round;
}

describe('isGameOver', () => {
  it('is false before the last question and true after it', () => {
    let game: Game = createGame(makePlayers('ann'), 2);
    expect(isGameOver(game)).toBe(false);

    game = finishRound(game, startRound(makeQuestion('q1'), game.players));
    expect(isGameOver(game)).toBe(false); // 1 of 2 done

    game = finishRound(game, startRound(makeQuestion('q2'), game.players));
    expect(isGameOver(game)).toBe(true); // 2 of 2 done
  });
});

describe('a full 10-question game', () => {
  it('produces the expected final scores and ranking', () => {
    let game = createGame(makePlayers('ann', 'ben', 'cat')); // defaults to 10 questions

    for (let i = 0; i < 10; i++) {
      let round = startRound(makeQuestion('q' + i, 'a'), game.players);
      round = answered(round, 'ann', 'a', 2000); // ann is always right
      round = answered(round, 'ben', i % 2 === 0 ? 'a' : 'b', 1000); // ben is right on even rounds
      // cat never answers
      game = finishRound(game, round);
    }

    expect(isGameOver(game)).toBe(true);
    const ranked = rankPlayers(game.players);
    expect(ranked.map((p) => [p.id, p.points, p.rank])).toEqual([
      ['ann', 1000, 1],
      ['ben', 500, 2],
      ['cat', 0, 3],
    ]);
  });
});