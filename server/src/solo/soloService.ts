import { randomUUID } from 'node:crypto';
import type { Db } from '../db/database';
import { buildGameQuestion } from '../db/gameQuestion';
import type { GameQuestion, PublicQuestion } from '../db/gameQuestion';
import { getQuestions } from '../db/questions';
import {
  QUESTIONS_PER_GAME,
  TIME_LIMIT_MS,
  createGame,
  createPlayer,
  finishRound,
  isGameOver,
  isLate,
  startRound,
  submitAnswer,
} from '../engine';
import type { Game, Player, Round } from '../engine';
import { selectQuestions } from '../selection/selectQuestions';

// ---------- What the player is allowed to see ----------

export interface QuestionStep {
  kind: 'question';
  gameId: string;
  questionNumber: number; // starts at 1
  totalQuestions: number;
  timeLimitMs: number;
  question: PublicQuestion; // has no correct answer in it
}

export type Outcome = 'correct' | 'wrong' | 'too_late' | 'no_answer';

// The only shape that contains the correct answer. It is built after the question is over.
export interface Reveal {
  outcome: Outcome;
  correctOptionId: string;
  chosenOptionId: string | null;
  timeTakenMs: number;
  pointsEarned: number;
  totalPoints: number;
  isLastQuestion: boolean;
}

export interface SoloResults {
  kind: 'results';
  gameId: string;
  points: number;
  correctCount: number;
  totalQuestions: number;
}

// ---------- What each action returns: a success, or a reason it was refused ----------

type Refused<Reason extends string> = { ok: false; reason: Reason };

export type StartResult = { ok: true; step: QuestionStep } | Refused<'no_questions'>;

export type AnswerResult =
  | { ok: true; reveal: Reveal }
  | Refused<'game_not_found' | 'already_answered' | 'wrong_question' | 'unknown_option'>;

export type NextResult =
  | { ok: true; step: QuestionStep | SoloResults }
  | Refused<'game_not_found' | 'not_answered_yet'>;

export type ResultsResult =
  | { ok: true; results: SoloResults }
  | Refused<'game_not_found' | 'not_finished'>;

// ---------- What the server remembers about one game (never sent to the player) ----------

interface Session {
  id: string;
  phase: 'asking' | 'answered' | 'finished';
  questions: GameQuestion[];
  index: number; // position of the current question in the list
  game: Game;
  round: Round;
  askedAt: number; // when the current question was sent
  lastActiveAt: number; // when the player last did something
}

export interface SoloServiceOptions {
  db: Db;
  now?: () => number; // tests pass a fake clock
  random?: () => number; // tests pass repeatable random numbers
}

const PLAYER_ID = 'solo';

// noUncheckedIndexedAccess makes TypeScript ask "what if it is missing?". These two answer that once.
function currentQuestion(session: Session): GameQuestion {
  const question = session.questions[session.index];
  if (question === undefined) throw new Error('Solo game has no current question');
  return question;
}

function soloPlayer(game: Game): Player {
  const player = game.players[0];
  if (player === undefined) throw new Error('Solo game has no player');
  return player;
}

function toQuestionStep(session: Session): QuestionStep {
  return {
    kind: 'question',
    gameId: session.id,
    questionNumber: session.index + 1,
    totalQuestions: session.game.totalQuestions,
    timeLimitMs: TIME_LIMIT_MS,
    question: currentQuestion(session).publicView,
  };
}

function toResults(session: Session): SoloResults {
  const player = soloPlayer(session.game);
  return {
    kind: 'results',
    gameId: session.id,
    points: player.points,
    correctCount: player.correctCount,
    totalQuestions: session.game.totalQuestions,
  };
}

export function createSoloService(options: SoloServiceOptions) {
  const { db, now = Date.now, random = Math.random } = options;
  const sessions = new Map<string, Session>();

  // Finds a game and notes that its player is still here.
  function touch(gameId: string): Session | undefined {
    const session = sessions.get(gameId);
    if (session !== undefined) session.lastActiveAt = now();
    return session;
  }

  // An empty topic list means "all topics".
  function start(topics: string[] = [], count: number = QUESTIONS_PER_GAME): StartResult {
    const candidates = getQuestions(db, { status: 'live', topics });
    const questions = selectQuestions(candidates, { count, random }).map((row) => buildGameQuestion(row, random));

    const first = questions[0];
    if (first === undefined) return { ok: false, reason: 'no_questions' };

    const game = createGame([createPlayer(PLAYER_ID, 'You')], questions.length);
    const session: Session = {
      id: (randomUUID() + randomUUID()).replaceAll('-', ''),
      phase: 'asking',
      questions,
      index: 0,
      game,
      round: startRound(first.engine, game.players),
      askedAt: now(),
      lastActiveAt: now(),
    };
    sessions.set(session.id, session);
    return { ok: true, step: toQuestionStep(session) };
  }

  // optionId is null when the player ran out of time without choosing.
  function answer(gameId: string, questionId: string, optionId: string | null): AnswerResult {
    const session = touch(gameId);
    if (session === undefined) return { ok: false, reason: 'game_not_found' };

    const current = currentQuestion(session);
    if (questionId !== current.engine.id) return { ok: false, reason: 'wrong_question' };
    if (session.phase !== 'asking') return { ok: false, reason: 'already_answered' };

    const optionExists = current.publicView.options.some((option) => option.id === optionId);
    if (optionId !== null && !optionExists) return { ok: false, reason: 'unknown_option' };

    // Math.max: if the computer's clock is ever set back, the time must not become negative.
    const timeTakenMs = Math.max(0, now() - session.askedAt);

    if (optionId !== null) {
      const submitted = submitAnswer(session.round, { playerId: PLAYER_ID, optionId, timeTakenMs });
      if (!submitted.ok) throw new Error(`Engine refused the answer: ${submitted.reason}`);
      session.round = submitted.round;
    }

    const pointsBefore = soloPlayer(session.game).points;
    session.game = finishRound(session.game, session.round);
    session.phase = 'answered';
    const totalPoints = soloPlayer(session.game).points;

    let outcome: Outcome;
    if (optionId === null) outcome = 'no_answer';
    else if (optionId !== current.engine.correctOptionId) outcome = 'wrong';
    else if (isLate(timeTakenMs)) outcome = 'too_late';
    else outcome = 'correct';

    return {
      ok: true,
      reveal: {
        outcome,
        correctOptionId: current.engine.correctOptionId,
        chosenOptionId: optionId,
        timeTakenMs,
        pointsEarned: totalPoints - pointsBefore,
        totalPoints,
        isLastQuestion: isGameOver(session.game),
      },
    };
  }

  function next(gameId: string): NextResult {
    const session = touch(gameId);
    if (session === undefined) return { ok: false, reason: 'game_not_found' };
    if (session.phase === 'asking') return { ok: false, reason: 'not_answered_yet' };

    if (isGameOver(session.game)) {
      session.phase = 'finished';
      return { ok: true, step: toResults(session) };
    }

    session.index += 1;
    session.round = startRound(currentQuestion(session).engine, session.game.players);
    session.phase = 'asking';
    session.askedAt = now();
    return { ok: true, step: toQuestionStep(session) };
  }

  function results(gameId: string): ResultsResult {
    const session = touch(gameId);
    if (session === undefined) return { ok: false, reason: 'game_not_found' };
    if (session.phase !== 'finished') return { ok: false, reason: 'not_finished' };
    return { ok: true, results: toResults(session) };
  }

  // Deletes games nobody has touched for longer than maxIdleMs. Returns how many were deleted.
  function removeIdleSessions(maxIdleMs: number): number {
    let removed = 0;
    for (const [id, session] of sessions) {
      if (now() - session.lastActiveAt > maxIdleMs) {
        sessions.delete(id);
        removed += 1;
      }
    }
    return removed;
  }

  return { start, answer, next, results, removeIdleSessions };
}

export type SoloService = ReturnType<typeof createSoloService>;