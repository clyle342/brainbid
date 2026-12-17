import {describe, it, expect} from "vitest";
import {validateSeedQuestion} from "./seedValidation";

//Example quiz questions
const good = () => (
  {
    topic: "Geography",
    difficulty: "easy",
    prompt: "What is the capital of France?",
    correct: "Paris",
    wrong: ["London", "Berlin", "Madrid"],
    source_url: null,
    source_license: "original"
  });

  //runs the validator and returns just the list of error messages 
  function errorsFor (raw: unknown): string[] {
    const result = validateSeedQuestion(raw);
    return result.ok ? [] : result.errors;
  }
describe("validateSeedQuestions: accepting good questions", () => {
  it("accepts a valid question", () => {
    const result = validateSeedQuestion({...good(), topic: "Geography", correct: "Paris"});
    expect(result).toMatchObject({
      ok: true,
      question: {
        topic: "Geography",
        correct: "Paris"
      }
    });
  });
  it('returns the difficulty in lower case', () => {
    const result = validateSeedQuestion({...good(), difficulty: 'Easy'});
    if (!result.ok) {
        throw new Error(result.errors.join(', '));
    }
    expect(result.question.difficulty).toBe('easy');
});
});

it('accepts a source_url that starts with "http://"', () => {
    expect(validateSeedQuestion({...good(), source_url: "http://example.com/page"}).ok).toBe(true);
});

it('does not change the object it was given', () => {
    const input = {...good(), topic: 'Geography'};
    validateSeedQuestion(input);
    expect(input.topic).toBe('Geography');
});

describe("validateSeedQuestions: rejecting bad questions", () => {
    it ('rejects things that are not objects', () => {
        expect(errorsFor(null)).toContain("a question must be an object");
        expect(errorsFor('hello')).toEqual(["a question must be an object"]);
        expect(errorsFor(42)).toEqual(["a question must be an object"]);
    });

    it ('rejects a missing topic', () => {
        expect(errorsFor({...good(), topic: undefined})).toEqual(["Topic is required"]);
    });

    it ('rejects a missing difficulty', () => {
        expect(errorsFor({...good(), difficulty: 'underfined'})).toEqual(["Difficulty must be easy, medium, or hard"]);
    });
    it ('rejects a prompt that is too short or too long', () => {
    expect(errorsFor({...good(), prompt: 'Why?'})).toContain("Prompt must be at least 10 characters");
    expect(errorsFor({...good(), prompt: 'x'.repeat(301)})).toContain("Prompt must be at most 300 characters");
} )
it('rejects an empty wrong answer', () => {
    expect(errorsFor({...good(), wrong: ['London', '', 'Madrid']})).toEqual(["Wrong answer 2 is required"]);
});

it ('rejects duplicate answers, ignoring case', () => {
    expect(errorsFor({...good(),  wrong: ['London', 'paris', 'Madrid']})).toEqual(["All four answers must be different"]);
});
it ('rejects a source_url that is not a web address', () => {
    expect(errorsFor({...good(), source_url: "Wikipedia"})).toEqual(["Source URL must be a valid URL starting with http:// or https://"]);
});
it('reports every problem at once, not just the first one', () => {
    const errors = errorsFor({ ...good(), topic: '', difficulty: 'nope', correct: '' });
    expect(errors).toHaveLength(3);
});

it('trims extra spaces from the topic and the correct answer', () => {
    const result = validateSeedQuestion({...good(), topic: '  Geography  ', correct: '  Paris  '});
    expect(result.ok).toBe(true);
    if (!result.ok) {
        throw new Error(result.errors.join(', '));
    }
    expect(result.question.topic).toBe('Geography');
    expect(result.question.correct).toBe('Paris');
});

it ('rejects a wrong difficulty', () => {
    expect(errorsFor({...good(), difficulty: 'impossible'})).toEqual(["Difficulty must be easy, medium, or hard"]);
});

it ('rejects a wrong list with only two answers, one with four answers, and one with a plain string instead of a list', () => {
    expect(errorsFor({...good(), wrong: ['London', 'Berlin']})).toEqual(["Wrong must be a list of exactly 3 answers"]);
    expect(errorsFor({...good(), wrong: ['London', 'Berlin', 'Madrid', 'Rome']})).toEqual(["Wrong must be a list of exactly 3 answers"]);
    expect(errorsFor({...good(), wrong: 'London'})).toEqual(["Wrong must be a list of exactly 3 answers"]);
});

it ('rejects a missing source_license', () => {
    expect(errorsFor({...good(), source_license: undefined})).toEqual(["Source license is required"]);
});
});

