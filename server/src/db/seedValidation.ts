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
