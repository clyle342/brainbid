import { describe, expect, it } from 'vitest';
import { optionLook, revealMessage } from './reveal';
import type { Outcome, Reveal } from './types';

const options = [
  { id: 'a', text: 'Queen' },
  { id: 'b', text: 'Pink Floyd' },
  { id: 'c', text: 'The Beatles' },
];

// In these tests the right answer is always option b, Pink Floyd.
const makeReveal = (outcome: Outcome, chosenOptionId: string | null): Reveal => ({
  outcome,
  chosenOptionId,
  correctOptionId: 'b',
  timeTakenMs: 3_000,
  pointsEarned: outcome === 'correct' ? 100 : 0,
  totalPoints: 100,
  isLastQuestion: false,
});

describe('optionLook', () => {
  it('is plain for every option before the reveal', () => {
    expect(optionLook('b', null)).toBe('plain');
  });

  it('marks the right answer, the wrong choice, and nothing else', () => {
    const reveal = makeReveal('wrong', 'a');
    expect(optionLook('a', reveal)).toBe('wrong');
    expect(optionLook('b', reveal)).toBe('right');
    expect(optionLook('c', reveal)).toBe('plain');
  });

  it('marks a correct choice as right, not wrong', () => {
    expect(optionLook('b', makeReveal('correct', 'b'))).toBe('right');
  });
});

describe('revealMessage', () => {
  it('shows the points for a correct answer', () => {
    expect(revealMessage(makeReveal('correct', 'b'), options)).toBe('Correct! +100 points');
  });

  it('names the right answer after a wrong one', () => {
    expect(revealMessage(makeReveal('wrong', 'a'), options)).toBe('Wrong. The answer is Pink Floyd.');
  });

  it('explains when time ran out or the answer was late', () => {
    expect(revealMessage(makeReveal('no_answer', null), options)).toBe(
      'Time is up. The answer is Pink Floyd.',
    );
    expect(revealMessage(makeReveal('too_late', 'b'), options)).toBe(
      'Right, but too late for points. The answer is Pink Floyd.',
    );
  });
});