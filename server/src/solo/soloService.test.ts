import { describe, it, expect } from 'vitest';
import { openDatabase } from '../db/database';
import { insertQuestions } from '../db/questions';
import type { QuestionStatus, SeedQuestion } from '../db/questionTypes';
import { makeClock, seededRandom } from '../testing/helpers';
import { createSoloService } from './soloService.js';
import type { QuestionStep, Reveal, SoloResults } from './soloService.js';

// In these tests the correct option always has the text "right".
const seedRows = (topic: string, howMany: number): SeedQuestion[] =>
  Array.from({ length: howMany }, (_, index) => ({
    topic,
    difficulty: 'easy',
    prompt: `${topic} question ${index + 1}?`,
    correct: 'right',
    wrong: ['wrong 1', 'wrong 2', 'wrong 3'],
    source_url: null,
    source_license: 'original',
  }));

// A service with its own empty database, a fake clock and repeatable randomness.
function setup(
  rows: SeedQuestion[] = [...seedRows('Science', 10), ...seedRows('Music', 10)],
  status: QuestionStatus = 'live',
) {
  const db = openDatabase();
  insertQuestions(db, rows, status);
  const clock = makeClock();
  const service = createSoloService({ db, now: clock.now, random: seededRandom(1) });
  return { db, clock, service };
}

type Service = ReturnType<typeof setup>['service'];

// Each helper unwraps a successful result, or stops the test with a clear message.
function mustStart(service: Service, topics?: string[]): QuestionStep {
  const result = service.start(topics);
  if (!result.ok) throw new Error(`start failed: ${result.reason}`);
  return result.step;
}

function mustAnswer(service: Service, step: QuestionStep, optionId: string | null): Reveal {
  const result = service.answer(step.gameId, step.question.id, optionId);
  if (!result.ok) throw new Error(`answer failed: ${result.reason}`);
  return result.reveal;
}

function mustNext(service: Service, gameId: string): QuestionStep | SoloResults {
  const result = service.next(gameId);
  if (!result.ok) throw new Error(`next failed: ${result.reason}`);
  return result.step;
}

const rightOption = (step: QuestionStep): string =>
  step.question.options.find((option) => option.text === 'right')?.id ?? 'missing';

const wrongOption = (step: QuestionStep): string =>
  step.question.options.find((option) => option.text !== 'right')?.id ?? 'missing';

// Plays a whole game. "choose" decides the answer for each question.
function playAll(service: Service, first: QuestionStep, choose: (step: QuestionStep) => string | null) {
  const asked: QuestionStep[] = [];
  let step: QuestionStep | SoloResults = first;
  while (step.kind === 'question') {
    asked.push(step);
    mustAnswer(service, step, choose(step));
    step = mustNext(service, first.gameId);
  }
  return { asked, results: step };
}

describe('start', () => {
  it('returns the first of 10 questions, with four options and the time limit', () => {
    const step = mustStart(setup().service);
    expect(step.kind).toBe('question');
    expect(step.questionNumber).toBe(1);
    expect(step.totalQuestions).toBe(10);
    expect(step.timeLimitMs).toBe(15_000);
    expect(step.question.options).toHaveLength(4);
  });

  it('never sends the correct answer to the player', () => {
    const { service } = setup();
    const { asked } = playAll(service, mustStart(service), rightOption);
    for (const step of asked) {
      expect(Object.keys(step).sort()).toEqual([
        'gameId', 'kind', 'question', 'questionNumber', 'timeLimitMs', 'totalQuestions',
      ]);
      expect(Object.keys(step.question).sort()).toEqual(['id', 'options', 'prompt', 'topic']);
      expect(JSON.stringify(step)).not.toContain('correct');
    }
  });

  it('only asks about the chosen topics', () => {
    const { service } = setup();
    const { asked } = playAll(service, mustStart(service, ['Music']), rightOption);
    expect(new Set(asked.map((step) => step.question.topic))).toEqual(new Set(['Music']));
  });

  it('uses every topic when none is chosen', () => {
    const { service } = setup();
    const { asked } = playAll(service, mustStart(service), rightOption);
    expect(new Set(asked.map((step) => step.question.topic))).toEqual(new Set(['Science', 'Music']));
  });

  it('makes a shorter game when there are fewer than 10 questions', () => {
    const { service } = setup(seedRows('Technology', 3));
    const first = mustStart(service);
    expect(first.totalQuestions).toBe(3);
    const { asked, results } = playAll(service, first, rightOption);
    expect(asked).toHaveLength(3);
    expect(results.totalQuestions).toBe(3);
  });

  it('refuses to start when no question matches', () => {
    expect(setup().service.start(['Cooking'])).toEqual({ ok: false, reason: 'no_questions' });
  });

  it('never uses questions that are still in staging', () => {
    const { service } = setup(seedRows('Science', 10), 'staging');
    expect(service.start()).toEqual({ ok: false, reason: 'no_questions' });
  });

  it('gives every game a different, long id', () => {
    const { service } = setup();
    const ids = Array.from({ length: 50 }, () => mustStart(service).gameId);
    expect(new Set(ids).size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  it ('makes the game as long as the player asked', () => {
    const {service} = setup();
    for (const count of [5, 15]) {
      const result = service.start([], count);
      if (!result.ok) throw new Error (result.reason);
      expect (result.step.totalQuestions).toBe(count);
    }
  });

  it ('makes a shorter game when the player asks for more than there is', () => {
    const {service} =setup(seedRows('Technology', 3));
    const result = service.start([], 20);
    if (!result.ok) throw new Error(result.reason);
    expect (result.step.totalQuestions).toBe(3);
  });
});

describe('answer', () => {
  it('gives 100 points for a correct answer', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(4_000);
    expect(mustAnswer(service, step, rightOption(step))).toEqual({
      outcome: 'correct',
      correctOptionId: rightOption(step),
      chosenOptionId: rightOption(step),
      timeTakenMs: 4_000,
      pointsEarned: 100,
      totalPoints: 100,
      isLastQuestion: false,
    });
  });

  it('gives 0 points for a wrong answer and reveals the right one', () => {
    const { service } = setup();
    const step = mustStart(service);
    const reveal = mustAnswer(service, step, wrongOption(step));
    expect(reveal.outcome).toBe('wrong');
    expect(reveal.pointsEarned).toBe(0);
    expect(reveal.correctOptionId).toBe(rightOption(step));
  });

  it('accepts a correct answer at exactly 15 seconds', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(15_000);
    expect(mustAnswer(service, step, rightOption(step)).pointsEarned).toBe(100);
  });

  it('gives 0 points to a correct answer after 15 seconds', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(15_001);
    const reveal = mustAnswer(service, step, rightOption(step));
    expect(reveal.outcome).toBe('too_late');
    expect(reveal.pointsEarned).toBe(0);
  });

  it('treats no answer as 0 points and still reveals the right one', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(15_000);
    const reveal = mustAnswer(service, step, null);
    expect(reveal.outcome).toBe('no_answer');
    expect(reveal.pointsEarned).toBe(0);
    expect(reveal.chosenOptionId).toBeNull();
    expect(reveal.correctOptionId).toBe(rightOption(step));
  });

  it('refuses a second answer to the same question', () => {
    const { service } = setup();
    const step = mustStart(service);
    mustAnswer(service, step, wrongOption(step));
    expect(service.answer(step.gameId, step.question.id, rightOption(step))).toEqual({
      ok: false,
      reason: 'already_answered',
    });
  });

  it('refuses an answer meant for a different question', () => {
    const { service } = setup();
    const step = mustStart(service);
    expect(service.answer(step.gameId, 'some-other-id', rightOption(step))).toEqual({
      ok: false,
      reason: 'wrong_question',
    });
  });

  it('refuses an option that does not exist, and lets the player try again', () => {
    const { service } = setup();
    const step = mustStart(service);
    expect(service.answer(step.gameId, step.question.id, 'z')).toEqual({
      ok: false,
      reason: 'unknown_option',
    });
    expect(mustAnswer(service, step, rightOption(step)).pointsEarned).toBe(100);
  });

  it('refuses an unknown game', () => {
    expect(setup().service.answer('nope', '1', 'a')).toEqual({ ok: false, reason: 'game_not_found' });
  });
});

describe('next', () => {
  it('refuses to move on before the question is answered', () => {
    const { service } = setup();
    const step = mustStart(service);
    expect(service.next(step.gameId)).toEqual({ ok: false, reason: 'not_answered_yet' });
  });

  it('moves to question 2, which is a different question', () => {
    const { service } = setup();
    const first = mustStart(service);
    mustAnswer(service, first, rightOption(first));
    const second = mustNext(service, first.gameId);
    if (second.kind !== 'question') throw new Error('expected a question');
    expect(second.questionNumber).toBe(2);
    expect(second.question.id).not.toBe(first.question.id);
  });

  it('starts the clock again for each question', () => {
    const { service, clock } = setup();
    const first = mustStart(service);
    clock.advance(10_000);
    mustAnswer(service, first, rightOption(first));
    clock.advance(60_000); // reading the reveal costs the player nothing
    const second = mustNext(service, first.gameId);
    if (second.kind !== 'question') throw new Error('expected a question');
    clock.advance(2_000);
    expect(mustAnswer(service, second, rightOption(second)).timeTakenMs).toBe(2_000);
  });

  it('refuses an unknown game', () => {
    expect(setup().service.next('nope')).toEqual({ ok: false, reason: 'game_not_found' });
  });
});

describe('a whole game', () => {
  it('scores 1000 for ten correct answers and never repeats a question', () => {
    const { service } = setup();
    const { asked, results } = playAll(service, mustStart(service), rightOption);
    expect(new Set(asked.map((step) => step.question.id)).size).toBe(10);
    expect(results.points).toBe(1000);
    expect(results.correctCount).toBe(10);
  });

  it('counts only the correct answers', () => {
    const { service } = setup();
    const { results } = playAll(service, mustStart(service), (step) =>
      step.questionNumber <= 4 ? rightOption(step) : wrongOption(step),
    );
    expect(results.points).toBe(400);
    expect(results.correctCount).toBe(4);
  });

  it('says which question is the last one', () => {
    const { service } = setup(seedRows('Technology', 2));
    const first = mustStart(service);
    expect(mustAnswer(service, first, null).isLastQuestion).toBe(false);
    const second = mustNext(service, first.gameId);
    if (second.kind !== 'question') throw new Error('expected a question');
    expect(mustAnswer(service, second, null).isLastQuestion).toBe(true);
  });

  it('keeps two games separate', () => {
    const { service } = setup();
    const gameA = mustStart(service);
    const gameB = mustStart(service);
    mustAnswer(service, gameA, rightOption(gameA));
    expect(mustAnswer(service, gameB, wrongOption(gameB)).totalPoints).toBe(0);
  });
});

describe('results', () => {
  it('is refused until the game is finished', () => {
    const { service } = setup();
    const step = mustStart(service);
    expect(service.results(step.gameId)).toEqual({ ok: false, reason: 'not_finished' });
  });

  it('can be fetched again after the game', () => {
    const { service } = setup();
    const { results } = playAll(service, mustStart(service), rightOption);
    expect(service.results(results.gameId)).toEqual({ ok: true, results });
    expect(service.next(results.gameId)).toEqual({ ok: true, step: results });
  });

  it('refuses an unknown game', () => {
    expect(setup().service.results('nope')).toEqual({ ok: false, reason: 'game_not_found' });
  });
});

describe('removeIdleSessions', () => {
  it('removes a game nobody has touched for too long', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(60_001);
    expect(service.removeIdleSessions(60_000)).toBe(1);
    expect(service.next(step.gameId)).toEqual({ ok: false, reason: 'game_not_found' });
  });

  it('keeps a game alive while the player is active', () => {
    const { service, clock } = setup();
    const step = mustStart(service);
    clock.advance(50_000);
    mustAnswer(service, step, null);
    clock.advance(50_000); // 100 seconds since the start, but only 50 since the answer
    expect(service.removeIdleSessions(60_000)).toBe(0);
    expect(service.next(step.gameId).ok).toBe(true);
  });
});