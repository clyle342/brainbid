import { useEffect, useState } from 'react';
import { secondsLeft } from './countdown';
import { optionLook, revealMessage } from './reveal';
import type { QuestionStep, Reveal } from './types';

interface Props {
  step: QuestionStep;
  reveal: Reveal | null; // null until the question has been answered
  busy: boolean; // true while we wait for the server
  onAnswer: (optionId: string | null) => void;
  onNext: () => void;
}

export function QuestionCard({ step, reveal, busy, onAnswer, onNext }: Props) {
  const [deadline] = useState(() => Date.now() + step.timeLimitMs);
  const [seconds, setSeconds] = useState(() => secondsLeft(step.timeLimitMs, 0));
  const answering = reveal === null && !busy;

  useEffect(() => {
    if (!answering) return;
    const timer = setInterval(() => {
      const left = secondsLeft(deadline, Date.now());
      setSeconds(left);
      if (left === 0) onAnswer(null);
    }, 200);
    return () => clearInterval(timer);
  }, [answering, deadline, onAnswer]);

  return (
    <>
      <p>
        Question {step.questionNumber} of {step.totalQuestions} · {step.question.topic} · {seconds}s left
      </p>
      <h1>{step.question.prompt}</h1>

      <div className="options">
        {step.question.options.map((option) => (
          <button
            key={option.id}
            className={`option ${optionLook(option.id, reveal)}`}
            disabled={!answering}
            onClick={() => onAnswer(option.id)}
          >
            {option.text}
          </button>
        ))}
      </div>

      {reveal !== null && (
        <>
          <p role="status">{revealMessage(reveal, step.question.options)}</p>
          <p>Your score: {reveal.totalPoints}</p>
          <button className="start" disabled={busy} onClick={onNext}>
            {reveal.isLastQuestion ? 'See results' : 'Next question'}
          </button>
        </>
      )}
    </>
  );
}