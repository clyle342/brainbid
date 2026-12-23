import {describe, it, expect } from 'vitest'
import { openDatabase } from './database';
import {countByTopic, getQuestionById, getQuestions, insertQuestions, setStatus} from './questions';
import type { SeedQuestion } from './questionTypes';

//builds a valid seed quizes
const sample = (overrides: Partial<SeedQuestion> = {}): SeedQuestion => ({
    topic: 'Geography',
    difficulty: 'easy',
    prompt : 'What is the capital city of Kenya?',
    correct: 'Nairobi',
    wrong: ['Mombasa', 'Kisumu', 'Nakuru'],
    source_url: null,
    source_license: 'original',
    ...overrides,
});

const science = () => sample({ topic: 'Science', prompt: 'What is the chemical symbol for gold?', correct: 'Au', wrong: ['Ag', 'Gd', 'Pb'] });
const history = () => sample({ topic: 'History', prompt: 'In which year did the Titanic sink?', correct: '1912', wrong: ['1905', '1920', '1910'] });

describe ('insertQuestions', () =>
    it ('saves a question as staging by default, with the wrong answer in separate colums', () => {
        const db = openDatabase();
        const summary =insertQuestions (db, [sample ()]);
        expect (summary).toEqual({inserted: 1, skippedDuplicates: 0});

        const row = getQuestions(db, {status: 'staging'}) [0];
        expect(row?.correct).toBe('Nairobi');
        expect(row?.wrong1).toBe('Mombasa');
        expect(row?.wrong2).toBe('Kisumu');
        expect(row?.wrong3).toBe('Nakuru');
        expect(row?.status).toBe('staging');
    }));

it('can save questions straight as live', () =>{
    const db =openDatabase();
    insertQuestions(db, [sample()], 'live')
    expect(getQuestions(db, {status: 'live'})).toHaveLength(1);
    expect(getQuestions(db, {status: 'staging'})).toHaveLength(0);
});

it('skips a question whose prompt already exists', () => {
  const db = openDatabase();
  insertQuestions(db, [sample()]);
  const again = insertQuestions(db, [sample(), science()]);
  expect(again).toEqual({ inserted: 1, skippedDuplicates: 1 });
  expect(getQuestions(db, { status: 'staging' })).toHaveLength(2);
});

it ('keeps the source url and lisense', ()=> {
    const db =openDatabase();
    insertQuestions(db, [sample({source_url: 'https://example.com/kenya', source_license: 'CC BY-SA 4.0'})]);
    const row = getQuestions (db, {status: 'staging'})[0];
    expect(row?.source_url).toBe('https://example.com/kenya');
    expect(row?.source_license).toBe ( 'CC BY-SA 4.0');
});

describe('getQuestions', () => {
  it('returns only questions with the requested status', () => {
    const db = openDatabase();
    insertQuestions(db, [sample()], 'live');
    insertQuestions(db, [science()], 'staging');
    const live = getQuestions(db, { status: 'live' });
    expect(live).toHaveLength(1);
    expect(live[0]?.topic).toBe('Geography');
  });

  it('filters by topic', () => {
    const db = openDatabase();
    insertQuestions(db, [sample(), science(), history()], 'live');
    const result = getQuestions(db, { status: 'live', topics: ['Science', 'History'] });
    expect(result.map((row: { topic: string }) => row.topic)).toEqual(['Science', 'History']);
  });

  it('treats a missing or empty topic list as all topics', () => {
    const db = openDatabase();
    insertQuestions(db, [sample(), science(), history()], 'live');
    expect(getQuestions(db, { status: 'live' })).toHaveLength(3);
    expect(getQuestions(db, { status: 'live', topics: [] })).toHaveLength(3);
  });

  it('returns an empty list for a topic that does not exist', () => {
    const db = openDatabase();
    insertQuestions(db, [sample()], 'live');
    expect(getQuestions(db, { status: 'live', topics: ['Cooking'] })).toEqual([]);
  });

  it('treats dangerous-looking topic text as plain text, not as SQL', () => {
    const db = openDatabase();
    insertQuestions(db, [sample()], 'live');
    const nasty = "x'; DROP TABLE questions; --";
    expect(getQuestions(db, { status: 'live', topics: [nasty] })).toEqual([]);
    expect(getQuestions(db, { status: 'live' })).toHaveLength(1); // the table is still there
  });
});

describe('getQuestionById', () => {
  it('finds a question by its id', () => {
    const db = openDatabase();
    insertQuestions(db, [sample()], 'live');
    const first = getQuestions(db, { status: 'live' })[0];
    expect(getQuestionById(db, first?.id ?? -1)?.prompt).toBe('What is the capital city of Kenya?');
  });

  it('returns undefined when there is no such question', () => {
    const db = openDatabase();
    expect(getQuestionById(db, 12345)).toBeUndefined();
  });
});

describe('countByTopic', () => {
  it('counts questions per topic for one status', () => {
    const db = openDatabase();
    insertQuestions(db, [sample(), science(), history(), sample({ prompt: 'Which river is the longest in Africa?', correct: 'Nile', wrong: ['Congo', 'Niger', 'Zambezi'] })], 'live');
    insertQuestions(db, [sample({ topic: 'Music', prompt: 'How many keys does a standard piano have?', correct: '88', wrong: ['76', '61', '100'] })], 'staging');
    expect(countByTopic(db, 'live')).toEqual([
      { topic: 'Geography', count: 2 },
      { topic: 'History', count: 1 },
      { topic: 'Science', count: 1 },
    ]);
  });
});

describe('setStatus', () => {
  it('moves questions from staging to live and reports how many changed', () => {
    const db = openDatabase();
    insertQuestions(db, [sample(), science()]);
    const ids = getQuestions(db, { status: 'staging' }).map((row: { id: number }) => row.id);
    expect(setStatus(db, ids, 'live')).toBe(2);
    expect(getQuestions(db, { status: 'live' })).toHaveLength(2);
    expect(getQuestions(db, { status: 'staging' })).toHaveLength(0);
  });

  it('does nothing for an empty list of ids', () => {
    const db = openDatabase();
    expect(setStatus(db, [], 'live')).toBe(0);
  });
});