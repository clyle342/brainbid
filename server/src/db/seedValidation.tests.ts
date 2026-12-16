import {describe, it, expect} from "vitest";
import {validateSeedQuestion} from "./seedValidation";

//Example quiz questions
const good = () => (
  {
    topic: "Goegraphy",
    difficulty: "Easy",
    prompt: "What is the capital of France?",
    correct: "Paris",
    wrong1: "London",
    wrong2: "Berlin",
    wrong3: "Madrid",
    source_url: null,
    source_licence: "original"
  });

  //runs the validator and returns just the list of error messages 
  function errorsFor (raw: unknown): string[] {
    const result = validateSeedQuestion(raw);
    return result.ok ? [] : result.errors;
  }
describe("validateSeedQuestions: accepting good questions", () => {
  it("accepts a valid question", () => {
    const result = validateSeedQuestion({...good(), topic: "Geography", correct: "Paris"});
    expect(result.question.topic).toBe("Geography");
    expect(result.question.correct).toBe("Paris");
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
        expect(errorsFor(null)).toContain("Question must be an object");
        expect(errorsFor('hello')).toEqual(["Question must be an object"]);
        expect(errorsFor(42)).toEqual(["Question must be an object"]);
    });

    it ('rejects a missing topic', () => {
        expect(errorsFor({...good(), topic: undefined})).toContain("Missing required property: topic");
    });

    it ('rejects a missing difficulty', () => {
        expect(errorsFor({...good(), difficulty: 'impossible'})).toEqual(["Difficulty must be one of: Easy, Medium, Hard"]);
    });
});

it ('rejects a prompt that is too short or too long', () => {
    expect(errorsFor({...good(), prompt: 'Why?'})).toContain("Prompt must be between 10 characters");
    expect(errorsFor({...good(), prompt: 'x'.repeat(301)})).toContain("Prompt must be between 10 to 300 characters");
} )
it('rejects an empty wrong answer', () => {
    expect(errorsFor({...good(), wrong: ['London', 'Berlin', 'Madrid']})).toEqual(["Wrong answer 2 is required"]);
});

it ('rejects duplicate answers, ignoring case', () => {
    expect(errorsFor({...good(),  wrong: ['London', 'paris', 'Madrid']})).toEqual(["The four answers must be unique (case-insensitive)"]);
});
it ('rejects a source_url that is not a web address"', () => {
    expect(errorsFor({...good(), source_url: "Wikipedia"})).toEqual(["source_url must start with 'http://' or 'https://'"]);
});
it('reports very problem at once, not just the first one', () => {
    const errors = errorsFor({ ...good(), topic: '', difficulty: 'nope', correct: '' });
    expect(errors).toHaveLength(3);
});