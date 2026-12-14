import type { Answer, Player, Question, Round, SubmitResult } from './types';
import { scoreAnswer } from './scoring';

export function startRound(question: Question, players: Player[]): Round {
  return {
    question,
    playerIds: players.map((player) => player.id),
    answers: [],
    closed: false,
  };
}

export function closeRound(round: Round): Round {
  return { ...round, closed: true };
}

// Checks the answer. If it is allowed, returns a NEW round that includes it.
export function submitAnswer(round: Round, answer: Answer): SubmitResult {
  if (round.closed) return { ok: false, reason: 'round_closed' };

  if (!round.playerIds.includes(answer.playerId)) {
    return { ok: false, reason: 'unknown_player' };
  }

  if (round.answers.some((existing) => existing.playerId === answer.playerId)) {
    return { ok: false, reason: 'already_answered' };
  }

  if (!Number.isFinite(answer.timeTakenMs) || answer.timeTakenMs < 0) {
    return { ok: false, reason: 'invalid_time' };
  }

  return { ok: true, round: { ...round, answers: [...round.answers, answer] } };
}

// Turns a round's answers into updated players. Returns NEW player objects.
export function resolveRound(round: Round, players: Player[]): Player[] {
  return players.map((player) => {
    const answer = round.answers.find((a) => a.playerId === player.id);
    if (answer === undefined) return player; // did not answer: nothing changes

    const correct = answer.optionId === round.question.correctOptionId;
    const points = scoreAnswer({ correct, timeTakenMs: answer.timeTakenMs });
    if (points === 0) return player; // wrong or late: nothing changes

    return {
      ...player,
      points: player.points + points,
      correctCount: player.correctCount + 1,
      totalCorrectTimeMs: player.totalCorrectTimeMs + answer.timeTakenMs,
    };
  });
}