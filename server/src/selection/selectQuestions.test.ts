import { describe, it, expect } from "vitest";
import {selectQuestions} from './selectQuestions';
import type { QuestionRow } from "../db/questionTypes";
import { start } from "node:repl";
import { stat } from "node:fs";
import { randomBytes } from "node:crypto";

const makeRow = (id: number, topic: string): QuestionRow => ({
    id,
    topic,
    difficulty: 'easy',
    prompt: 'Question ${id)?',
    correct: 'right',
    wrong1: 'w1',
    wrong2: 'w2',
    wrong3: 'w3',
    source_url: null,
    source_license: 'original',
    status: 'live',
    times_shown: 0,
    times_correct: 0,
});

//makes howMany quizzes for one topic
const topicRows = (topic: string, howMany: number, startId: number): QuestionRow[] => 
    Array.from ({length: howMany},(_, index) => makeRow (startId + index, topic));
const threeTopics = () => [
    ...topicRows ('Geography', 10, 1),
    ...topicRows ('Science', 10, 101),
    ...topicRows ('History', 10, 201),
];

//longest streak of quizzes from the same topic
function longestRun (rows: QuestionRow[]): number {
    let longest = 0;
    let current = 0;
    let previous = '';
    for (const row of rows) {
        current = row.topic === previous ? current + 1 : 1;
        previous = row.topic;
        longest = Math.max (longest, current);
    }
    return longest
}

//repeatable pseudo-random generator
const seededRandom = (seed: number) => {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296
    };
};

describe ('selectQuestions: the basics', () => {
    it ('returns 10 questions by default', () => {
        expect (selectQuestions(threeTopics(), {random: seededRandom(1) })).toHaveLength(10);
    });
});

it ('returns the number of questions asked for', () => {
    expect (selectQuestions(threeTopics() {count: 6, random: seededRandom(1)})).toHaveLength (6);
});

it ('never repeats a question', () => {
    for (let seed = 1; seed <= 50; seed ++) {
        const ids = selectQuestions (threeTopics(), {random: seededRandom (seed)}).map((row) => row.id);
        expect(new Set(ids).size) .toBe (ids.length);
    }
});

it('only uses questions it was given', () => {
    const given = threeTopics();
    const givenIds = given.map((row) => row.id);
    for (const row of selectQuestions(given, { random: seededRandom(2) })) {
      expect(givenIds).toContain(row.id);
    }
  });

  it('does not change the list it was given', () => {
    const given = threeTopics();
    const before = given.map((row) => row.id);
    selectQuestions(given, { random: seededRandom(3) });
    expect(given.map((row) => row.id)).toEqual(before);
  });

describe('selectQuestions: variety', () => {
  it('spreads questions evenly across topics', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const chosen = selectQuestions(threeTopics(), { random: seededRandom(seed) });
      for (const topic of ['Geography', 'Science', 'History']) {
        const howMany = chosen.filter((row) => row.topic === topic).length;
        expect(howMany).toBeGreaterThan(2); // 3 or 4 out of 10
        expect(howMany).toBeLessThan(5);
      }
    }
  });

  it('uses every topic when there are enough questions to go round', () => {
    const many = [...threeTopics(), ...topicRows('Music', 10, 301), ...topicRows('Sports', 10, 401)];
    const topics = new Set(selectQuestions(many, { random: seededRandom(4) }).map((row) => row.topic));
    expect(topics.size).toBe(5);
  });

  it('never has more than 2 in a row from one topic', () => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(longestRun(selectQuestions(threeTopics(), { random: seededRandom(seed) }))).toBeLessThan(3);
    }
  });

  it('keeps the limit even when one topic has few questions', () => {
    const lopsided = [...topicRows('Technology', 3, 1), ...topicRows('Music', 10, 101)];
    for (let seed = 1; seed <= 100; seed++) {
      const chosen = selectQuestions(lopsided, { random: seededRandom(seed) });
      expect(chosen).toHaveLength(10);
      expect(longestRun(chosen)).toBeLessThan(3);
    }
  });

  it('can be told to allow only 1 in a row', () => {
    const two = [...topicRows('A', 5, 1), ...topicRows('B', 5, 101)];
    for (let seed = 1; seed <= 50; seed++) {
      expect(longestRun(selectQuestions(two, { maxInARow: 1, random: seededRandom(seed) }))).toBe(1);
    }
  });

  it('mixes up the selection from one game to the next', () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      results.add(
        selectQuestions(threeTopics(), { random: seededRandom(seed) })
          .map((row) => row.id)
          .join(','),
      );
    }
    expect(results.size).toBeGreaterThan(10);
  });

  it('gives the same questions in the same order for the same random numbers', () => {
    const first = selectQuestions(threeTopics(), { random: seededRandom(7) }).map((row) => row.id);
    const second = selectQuestions(threeTopics(), { random: seededRandom(7) }).map((row) => row.id);
    expect(first).toEqual(second);
  });
});

describe('selectQuestions: not enough questions', () => {
  it('returns everything it has when there are fewer than asked for', () => {
    const few = topicRows('Technology', 3, 1);
    const chosen = selectQuestions(few, { random: seededRandom(1) });
    expect(chosen).toHaveLength(3);
    expect(new Set(chosen.map((row) => row.id)).size).toBe(3);
  });

  it('returns an empty list when there are no questions', () => {
    expect(selectQuestions([])).toEqual([]);
  });

  it('still works with a single topic, even though it cannot avoid streaks', () => {
    const chosen = selectQuestions(topicRows('Science', 20, 1), { random: seededRandom(1) });
    expect(chosen).toHaveLength(10);
  });
});