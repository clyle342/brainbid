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
    wrong1: 'Kisumu',
    wrong2: 'Nakuru',
    wrong3: 'Mombasa',
    source_url: 'null',
    source_license: 'original',
    times_shown: 0,
    times_correct: 0,
    ...overrides,
    status: overrides.status ?? 'active',
    });

