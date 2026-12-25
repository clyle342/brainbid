import { useEffect, useState } from 'react';
import { getTopics, startGame } from './api';
import { TopicPicker } from './TopicPicker';
import type { QuestionStep, TopicCount } from './types';

function App() {
  const [topics, setTopics] = useState<TopicCount[]>([]);
  const [step, setStep] = useState<QuestionStep | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((problem: Error) => setError(problem.message));
  }, []);

  async function handleStart(selected: string[]) {
    try {
      setStep(await startGame(selected));
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  if (error !== '') return <main>Something went wrong: {error}</main>;
  if (topics.length === 0) return <main>Loading topics…</main>;
  if (step === null) {
    return (
      <main>
        <TopicPicker topics={topics} onStart={handleStart} />
      </main>
    );
  }

  return (
    <main>
      <p>
        Question {step.questionNumber} of {step.totalQuestions} · {step.question.topic}
      </p>
      <h1>{step.question.prompt}</h1>
      <ul>
        {step.question.options.map((option) => (
          <li key={option.id}>{option.text}</li>
        ))}
      </ul>
    </main>
  );
}

export default App;