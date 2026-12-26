import { describe, expect, it } from 'vitest';
import { countQuestions, toggleTopic } from './topics';

describe('toggleTopic', () => {
  it('adds a missing topic', () => {
    expect(toggleTopic(['history'], 'science')).toEqual([
      'history',
      'science',
    ]);
  });

  it('removes a selected topic', () => {
    expect(toggleTopic(['history', 'science'], 'history')).toEqual([
      'science',
    ]);
  });

    it('does not change the list it was given', () => {
    const selected = ['history'];
    toggleTopic(selected, 'science');
    expect(selected).toEqual(['history']);
  });
});

describe('countQuestions', () => {
  const topics = [
    { topic: 'history', count: 4 },
    { topic: 'science', count: 6 },
  ];

  it('counts every topic when none are selected', () => {
    expect(countQuestions(topics, [])).toBe(10);
  });

  it('counts only selected topics', () => {
    expect(countQuestions(topics, ['science'])).toBe(6);
  });
});
