import {describe, it, expect} from 'vitest';
import {buildGameQuestion, shuffle} from './gameQuestion';
import type {QuestionRow} from './questionTypes';

//every test opens its own brand-new empty in memory db

const row = (overrides: Partial<QuestionRow> = {}): QuestionRow => ({
    id: 7,
  topic: 'Geography',
  difficulty: 'easy',
  prompt: 'What is the capital city of Kenya?',
  correct: 'Nairobi',
  wrong1: 'Mombasa',
  wrong2: 'Kisumu',
  wrong3: 'Nakuru',
  source_url: null,
  source_license: 'original',
  status: 'live',
  times_shown: 0,
  times_correct: 0,
  ...overrides,
    });

//a predictable stand in for Math.random
const fixedRandom = (...numbers: number []) => {
    let position = 0;
    return () => numbers [position++ % numbers.length] as number;
};

//repeatable pseudo-random generator
const seededRandom = (seed: number) => {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
    };
};

describe ('shuffle', () => {
    it ('keeps every item and does not change the original list', () => {
        const original = [1, 2, 3, 4];
        const result = shuffle (original, seededRandom(1));
        expect ([...result].sort()).toEqual ([1, 2, 3, 4]);
        expect (original).toEqual ([1, 2, 3, 4]);
    });
});

it ('never puts the correct answer in the public view', () => {
    const {publicView} = buildGameQuestion (row(), seededRandom(5));
    expect (Object.keys (publicView).sort()).toEqual(['id', 'options', 'prompt', 'topic']);
    for (const option of publicView.options) {
        expect (Object.keys(option).sort()).toEqual (['id', 'text'])
    }
    expect(JSON.stringify(publicView).includes('correctOptionId')).toBe (false);
});

it ('records which option id is correct for the scoring engine', () => {
    const {engine, publicView} = buildGameQuestion(row(), seededRandom(99));
    const winner = publicView.options.find ((option) => option.id === engine.correctOptionId);
    expect (winner?.text).toBe('Nairobi');
});

it ('uses the database id as the question id', () => {
    const {engine, publicView} = buildGameQuestion (row({id: 42}));
    expect (engine.id).toBe('42');
    expect (publicView.id).toBe('42');
});

it ('gives the same order when given random numbers', () => {
    const first = buildGameQuestion (row(), fixedRandom(0, 0, 0));
    const second = buildGameQuestion (row(), fixedRandom (0, 0, 0));
    expect (first.publicView.options).toEqual(second.publicView.options)
    expect(first.engine.correctOptionId).toBe ('d');
});

it ('puts the correct answer in each position about equally often', () => {
    const random = seededRandom (12345);
    const counts: Record<string, number> = {a:0, b:0, c:0, d:0};
    for (let i = 0; i<4000; i++) {
        const id = buildGameQuestion(row(), random).engine.correctOptionId;
        counts[id] = (counts [id] ?? 0) +1;
    }
    for (const id of ['a', 'b', 'c', 'd']) {
        expect (counts[id]).toBeGreaterThan(850);
        expect (counts[id]).toBeLessThan(1150);
    }
});