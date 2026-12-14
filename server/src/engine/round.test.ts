import { describe, it, expect } from 'vitest';
import { startRound, closeRound, submitAnswer, resolveRound } from './round';
import { makeAnswer, makePlayers, makeQuestion } from './testHelpers';
import type { Round } from './types';

// Helper: submit an answer and return the new round (fails loudly if rejected).
function submitOk(round: Round, playerId: string, optionId: string, ms: number): Round {
  const result = submitAnswer(round, makeAnswer(playerId, optionId, ms));
  if (!result.ok) throw new Error('expected the answer to be accepted: ' + result.reason);
  return result.round;
}

describe('submitAnswer', () => {
  it('accepts a first answer from a known player', () => {
    const round = startRound(makeQuestion(), makePlayers('ann', 'ben'));
    const result = submitAnswer(round, makeAnswer('ann', 'a', 2000));
    expect(result.ok).toBe(true);
  });

  it('rejects a second answer from the same player and keeps the first', () => {
    const round = submitOk(startRound(makeQuestion(), makePlayers('ann')), 'ann', 'a', 2000);
    const second = submitAnswer(round, makeAnswer('ann', 'b', 3000));
    expect(second).toEqual({ ok: false, reason: 'already_answered' });
    expect(round.answers).toHaveLength(1);
    expect(round.answers[0]?.optionId).toBe('a');
  });

  it('rejects an answer from an unknown player', () => {
    const round = startRound(makeQuestion(), makePlayers('ann'));
    expect(submitAnswer(round, makeAnswer('zed', 'a', 1000))).toEqual({
      ok: false,
      reason: 'unknown_player',
    });
  });

  it('rejects an answer after the round has closed', () => {
    const closed = closeRound(startRound(makeQuestion(), makePlayers('ann')));
    expect(submitAnswer(closed, makeAnswer('ann', 'a', 1000))).toEqual({
      ok: false,
      reason: 'round_closed',
    });
  });

  it('rejects impossible times (negative or not a number)', () => {
    const round = startRound(makeQuestion(), makePlayers('ann'));
    expect(submitAnswer(round, makeAnswer('ann', 'a', -5))).toEqual({ ok: false, reason: 'invalid_time' });
    expect(submitAnswer(round, makeAnswer('ann', 'a', Number.NaN))).toEqual({ ok: false, reason: 'invalid_time' });
  });

  it('does not change the original round', () => {
    const round = startRound(makeQuestion(), makePlayers('ann'));
    submitAnswer(round, makeAnswer('ann', 'a', 1000));
    expect(round.answers).toHaveLength(0);
  });
});

describe('resolveRound', () => {
  it('gives 100 points and counts a correct answer for correct players', () => {
    const players = makePlayers('ann');
    const round = submitOk(startRound(makeQuestion(), players), 'ann', 'a', 2000);
    const after = resolveRound(round, players);
    expect(after[0]?.points).toBe(100);
    expect(after[0]?.correctCount).toBe(1);
  });

  it('leaves a player who did not answer at 0 points and 0 time', () => {
    const players = makePlayers('ann', 'ben');
    const round = submitOk(startRound(makeQuestion(), players), 'ann', 'a', 2000);
    const ben = resolveRound(round, players)[1];
    expect(ben?.points).toBe(0);
    expect(ben?.totalCorrectTimeMs).toBe(0);
  });

  it('adds time only for correct, on-time answers', () => {
    const players = makePlayers('ann', 'ben', 'cat');
    let round = startRound(makeQuestion(), players);
    round = submitOk(round, 'ann', 'a', 2000); // correct
    round = submitOk(round, 'ben', 'b', 1000); // wrong
    round = submitOk(round, 'cat', 'a', 16_000); // correct but late
    const after = resolveRound(round, players);
    expect(after[0]?.totalCorrectTimeMs).toBe(2000);
    expect(after[1]?.totalCorrectTimeMs).toBe(0);
    expect(after[2]?.totalCorrectTimeMs).toBe(0);
  });

  it('gives nobody points when everyone is wrong', () => {
    const players = makePlayers('ann', 'ben');
    let round = startRound(makeQuestion(), players);
    round = submitOk(round, 'ann', 'b', 1000);
    round = submitOk(round, 'ben', 'c', 1000);
    const after = resolveRound(round, players);
    expect(after.map((p) => p.points)).toEqual([0, 0]);
  });

  it('does not change the original players', () => {
    const players = makePlayers('ann');
    const round = submitOk(startRound(makeQuestion(), players), 'ann', 'a', 2000);
    resolveRound(round, players);
    expect(players[0]?.points).toBe(0);
  });
});