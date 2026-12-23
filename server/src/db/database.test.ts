import {describe, it, expect} from 'vitest';
import {openDatabase} from './database';
import type {Db} from './database';

//every test opens its own brand-new empty in memory db

const insertRaw =(db: Db, overrides: Record<string, string> = {}) => {
    const row ={
        topic: 'Geography',
        difficulty: 'easy',
        prompt: 'What is the capital city of Kenya?',
        correct: 'Nairobi',
        wrong1: 'Kisumu',
        wrong2: 'Nakuru',
        wrong3: 'Mombasa',
        source_url: 'null',
        source_license: 'original',
        ...overrides
    };
    return db
    .prepare(
        'INSERT INTO questions (topic, difficulty, prompt, correct, wrong1, wrong2, wrong3, source_license) VALUES (@topic, @difficulty, @prompt, @correct, @wrong1, @wrong2, @wrong3, @source_license)',
    )
    .run(row);
};

describe ('database layout', () => {
    it ('creates the questions and reports table', () => {
        const db = openDatabase();
        const tables = db.prepare(
            "SELECT name FROM sqlite_master WHERE type='table'").all() as {name: string}[];
        const names = tables.map((table) => table.name);
        expect(names).toContain('questions');
        expect(names).toContain('reports');
    });
});

it ('gives new questions the staging status and zero counters by default', () => {
    const db = openDatabase();
    insertRaw(db);
   const row = db.prepare(
  'SELECT status, times_shown, times_correct FROM questions'
).get() as {
  status: string;
  times_shown: number;
  times_correct: number;
};

expect(row.status).toBe('staging');
expect(row.times_shown).toBe(0);
expect(row.times_correct).toBe(0);
}); 

it ('refuses a difficulty that is not easy, medium, or hard', () => {
    const db = openDatabase();
    expect(() => insertRaw(db, {difficulty: 'Easy'})).toThrow();
});

it('refuses two questions with the same prompt', () => {
    const db = openDatabase();
    insertRaw(db);
    expect(() => insertRaw(db)).toThrow();
});

it ('refuses a report about a question that does not exist', () => {
    const db = openDatabase();
    expect(() => 
        db.prepare('INSERT INTO reports (question_id, reason) VALUES (999, ?)').run( 'Wrong')).toThrow();});

it ('is safe to open twice (creaing tables only if missing)', () => {
    const db =openDatabase();
    insertRaw (db);
    db.exec ('CREATE TABLE IF NOT EXISTS questions (id INTEGER PRIMARY KEY)');
    const count = db.prepare ('SELECT COUNT (*) AS n FROM questions').get() as {
        n: number
    };
    expect(count.n).toBe (1);
    });
