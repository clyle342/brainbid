import { describe, expect, it } from 'vitest';
import { countQuestions, toggleTopic, gameLength } from './topics';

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

describe('gameLength', () => {
  const topics = [
    { topic: 'history', count: 4 },
    { topic: 'science', count: 6 },
  ];

  it('is the number the player wants when there are enough questions', () => {
    expect(gameLength(topics, [], 5)).toBe(5);
  });

  it('is shorter when the topics do not have enough questions', () => {
    expect(gameLength(topics, ['history'], 10)).toBe(4);
  });
});
