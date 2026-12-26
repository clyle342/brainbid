import { useEffect, useState } from 'react';
import { getTopics, nextStep, sendAnswer, startGame } from './api';
import { QuestionCard } from './QuestionCard';
import { Results } from './Results';
import { TopicPicker } from './TopicPicker';
import { Welcome } from './Welcome';
import type { QuestionStep, Reveal, SoloResults, TopicCount } from './types';

function App() {
  const [welcomed, setWelcomed] = useState(false);
  const [topics, setTopics] = useState<TopicCount[]>([]);
  const [step, setStep] = useState<QuestionStep | SoloResults | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((problem: Error) => setError(problem.message));
  }, []);

  // Runs one server action at a time, and shows the error screen if it fails.
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleStart(selected: string[], count: number) {
    run(async () => setStep(await startGame(selected, count)));
  }

  function handleAnswer(question: QuestionStep, optionId: string | null) {
    run(async () => setReveal(await sendAnswer(question.gameId, question.question.id, optionId)));
  }

  function handleNext(gameId: string) {
    run(async () => {
      const next = await nextStep(gameId);
      setReveal(null);
      setStep(next);
    });
  }

  function currentScreen() {
    if (error !== '') {
      return (
        <>
          <p>Something went wrong: {error}</p>
          <button className="start" onClick={() => window.location.reload()}>
            Start again
          </button>
        </>
      );
    }
    if (!welcomed) return <Welcome onPlay={() => setWelcomed(true)} />;
    if (topics.length === 0) return <p>Loading topics…</p>;
    if (step === null) return <TopicPicker topics={topics} onStart={handleStart} />;
    if (step.kind === 'results') return <Results results={step} onPlayAgain={() => setStep(null)} />;
    return (
      <QuestionCard
        key={step.question.id}
        step={step}
        reveal={reveal}
        busy={busy}
        onAnswer={(optionId) => handleAnswer(step, optionId)}
        onNext={() => handleNext(step.gameId)}
      />
    );
  }

  return <main>{currentScreen()}</main>;
}

export default App;