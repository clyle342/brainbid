import { describe, it, expect } from 'vitest';
import { isLate, scoreAnswer } from './scoring';

describe('scoreAnswer', () => {
  it('gives 100 points for a correct, on-time answer', () => {
    expect(scoreAnswer({ correct: true, timeTakenMs: 3000 })).toBe(100);
  });

  it('gives 0 points for a wrong answer', () => {
    expect(scoreAnswer({ correct: false, timeTakenMs: 3000 })).toBe(0);
  });

  it('gives 0 points for a correct answer that is late', () => {
    expect(scoreAnswer({ correct: true, timeTakenMs: 15_001 })).toBe(0);
  });
});

describe('isLate', () => {
  it('treats exactly 15,000 ms as on time', () => {
    expect(isLate(15_000)).toBe(false);
  });

  it('treats 15,001 ms as late', () => {
    expect(isLate(15_001)).toBe(true);
  });
});