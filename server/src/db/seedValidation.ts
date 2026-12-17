import type {SeedQuestion} from './questionTypes';
import {DIFFICULTIES} from './questionTypes';

export type ValidationResult = 
| {ok: true; question: SeedQuestion}
| {ok: false; errors: string[]};

interface TextLimits {
  min?: number;
  max: number;
}

//checks that a value is a real text of an allowed length
//returns the trimmed text or '' and records an error if the text is unacceptable
function cleanText(value: unknown, label: string, errors: string[], limits: TextLimits): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
        errors.push(`${label} is required`);
        return '';
    }

    const text = value.trim();
    const min = limits.min ?? 1;

    if (text.length < min) {
        errors.push(`${label} must be at least ${min} characters`);
        return '';
    }
    if (text.length > limits.max) {
        errors.push(`${label} must be at most ${limits.max} characters`);
        return '';
    }
    return text;
}

export function validateSeedQuestion(raw: unknown): ValidationResult {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
        return {ok: false, errors: ['a question must be an object']};
    }
    
    const item = raw as Record<string, unknown>;
    const errors: string[] = [];

    const topic = cleanText(item.topic, 'Topic', errors, {max: 40});
    const prompt = cleanText(item.prompt, 'Prompt', errors, {min: 10, max: 300});
    const correct = cleanText(item.correct, 'Correct answer', errors, {max: 100});
    const license = cleanText(item.source_license, 'Source license', errors, {max: 100});

   const rawDifficulty = typeof item.difficulty === 'string' ? item.difficulty.trim().toLowerCase() : '';
   const difficulty = DIFFICULTIES.find((d) => d === rawDifficulty);
    if (difficulty === undefined) {
        errors.push('Difficulty must be easy, medium, or hard');
    }

    const rawWrong = item.wrong;
    let wrong: [string, string, string] = ['', '', ''];
    if (Array.isArray(rawWrong) && rawWrong.length === 3) {
        wrong = [
            cleanText(rawWrong[0], 'Wrong answer 1', errors, {max: 100}),
            cleanText(rawWrong[1], 'Wrong answer 2', errors, {max: 100}),
            cleanText(rawWrong[2], 'Wrong answer 3', errors, {max: 100})
        ];
    }else{
        errors.push('Wrong must be a list of exactly 3 answers');
    }

    //All four answers must be different, ignoring capital letters and extra spaces.
    const answers = [correct, ...wrong].filter((text) => text !=='');
    const distinct = new Set(answers.map((text) => text.toLowerCase()));
    if (distinct.size !== answers.length) {
        errors.push('All four answers must be different');
    }

    let source_url: string | null = null;
    const rawUrl = item.source_url;
    if (rawUrl !== null && rawUrl !== undefined) {
        const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (url.startsWith('http://') || url.startsWith('https://')) {
            source_url = url;
        } else {
            errors.push('Source URL must be a valid URL starting with http:// or https://');
        }
    }

    if (difficulty === undefined || errors.length > 0) {
        return {ok: false, errors};
    }

    return {
        ok: true,
        question: {
            topic,
            difficulty,
            prompt,
            correct,
            wrong,
            source_url: source_url,
            source_license: license
        }
    };
}