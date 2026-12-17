import { describe, it, expect } from 'vitest';
import seed from '../../data/seed-questions.json';
import { validateSeedQuestion } from './seedValidation';

describe('data/seed-questions.json', () => {
    it('contains only valid questions', () => {
        const problems = seed.flatMap((item, index) => {
            const result = validateSeedQuestion(item);
            return result.ok ? [] : result.errors.map((message) => `Question ${index + 1}: ${message}`);
        });
        expect(problems).toEqual([]);
    });
    it ('has no duplicate prompts', () => {
        const prompts = seed.map((item) => item.prompt.trim().toLowerCase());
        expect(new Set(prompts).size).toBe(prompts.length);
    });
});