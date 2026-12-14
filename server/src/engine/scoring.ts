import { POINTS_PER_CORRECT, TIME_LIMIT_MS } from './rules';

// An answer is late only if it took MORE than the limit. Exactly 15,000 ms is fine.
export function isLate(timeTakenMs: number): boolean {
  return timeTakenMs > TIME_LIMIT_MS;
}

export function scoreAnswer(input: { correct: boolean; timeTakenMs: number }): number {
  if (!input.correct) return 0;
  if (isLate(input.timeTakenMs)) return 0;
  return POINTS_PER_CORRECT;
}