import type { SoloResults } from './types';

interface Props {
  results: SoloResults;
  onPlayAgain: () => void;
}

export function Results({ results, onPlayAgain }: Props) {
  return (
    <>
      <h1>You scored {results.points} points</h1>
      <p>
        {results.correctCount} of {results.totalQuestions} answered correctly in time.
      </p>
      <button className="start" onClick={onPlayAgain}>
        Play again
      </button>
    </>
  );
}