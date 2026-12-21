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
        const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as {name: string}[];
        const names = tables.map((table) => table.name);
        expect(names).toContain('questions');
        expect(names).toContain('reports');
    });
});

it ('gives new questions the staging status and zero counters by default', () => {
    const db = openDatabase();
    insertRaw(db);
    const row = db.prepare ('SELECT status, time_shown, times_correct, times_wrong FROM questions').get() as 
    {
    status: string;
    time_shown: number;
     times_correct: number;
     times_wrong: number;
    };

    expect(row).toEqual({
        status: 'staging',
        time_shown: 0,
        times_correct: 0,
        times_wrong: 0,
    });
});

