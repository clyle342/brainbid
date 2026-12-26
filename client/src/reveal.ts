import type { QuestionStep, Reveal } from './types';

type Options = QuestionStep['question']['options'];

// How one option button should look. Before the reveal, every option is plain.
export function optionLook(optionId: string, reveal: Reveal | null): 'plain' | 'right' | 'wrong' {
  if (reveal === null) return 'plain';
  if (optionId === reveal.correctOptionId) return 'right';
  if (optionId === reveal.chosenOptionId) return 'wrong';
  return 'plain';
}

export function revealMessage(reveal: Reveal, options: Options): string {
  if (reveal.outcome === 'correct') return `Correct! +${reveal.pointsEarned} points`;

  const start = {
    wrong: 'Wrong.',
    too_late: 'Right, but too late for points.',
    no_answer: 'Time is up.',
  }[reveal.outcome];
  const answer = options.find((option) => option.id === reveal.correctOptionId)?.text;
  return `${start} The answer is ${answer}.`;
}