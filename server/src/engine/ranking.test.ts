import { describe, it, expect } from 'vitest';
import { rankPlayers } from './ranking';
import { withScore } from './testHelpers';

describe('rankPlayers', () => {
  it('orders players by points, highest first', () => {
    const ranked = rankPlayers([withScore('a', 100, 0), withScore('b', 300, 0), withScore('c', 200, 0)]);
    expect(ranked.map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });

  it('breaks a points tie using the lower total time', () => {
    const ranked = rankPlayers([withScore('slow', 200, 9000), withScore('fast', 200, 4000)]);
    expect(ranked.map((p) => p.id)).toEqual(['fast', 'slow']);
    expect(ranked.map((p) => p.rank)).toEqual([1, 2]);
  });

  it('gives a shared rank to equal points and equal time, then skips a rank', () => {
    const ranked = rankPlayers([withScore('a', 200, 5000), withScore('b', 200, 5000), withScore('c', 100, 1000)]);
    expect(ranked.map((p) => p.rank)).toEqual([1, 1, 3]);
  });

  it('gives rank 1 to a single player', () => {
    expect(rankPlayers([withScore('a', 0, 0)]).map((p) => p.rank)).toEqual([1]);
  });

  it('returns an empty list for no players', () => {
    expect(rankPlayers([])).toEqual([]);
  });

  it('does not change the original list', () => {
    const original = [withScore('a', 100, 0), withScore('b', 300, 0)];
    const snapshot = JSON.stringify(original);
    rankPlayers(original);
    expect(JSON.stringify(original)).toBe(snapshot);
  });
});