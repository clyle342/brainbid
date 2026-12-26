import { useState } from 'react';
import { GAME_LENGTHS, gameLength, toggleTopic } from './topics';
import type { TopicCount } from './types';

interface Props {
  topics: TopicCount[];
  onStart: (selected: string[], count: number) => void;
}

export function TopicPicker({ topics, onStart }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const length = gameLength(topics, selected, count);

  return (
    <>
      <h1>What do you want to know?</h1>
      <p>Pick your topics, or be surprised!</p>

      <div className="topics">
        {topics.map(({ topic }) => (
          <button
            key={topic}
            className="topic"
            aria-pressed={selected.includes(topic)}
            onClick={() => setSelected(toggleTopic(selected, topic))}
          >
            {topic}
          </button>
        ))}
      </div>

      <p>How many questions?</p>
      <div className="topics">
        {GAME_LENGTHS.map((option) => (
          <button
            key={option}
            className="topic"
            aria-pressed={option === count}
            onClick={() => setCount(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <p>Questions in this game: {length}</p>
      {length < count && <p>Pick more topics for a longer game.</p>}
      <button className="start" onClick={() => onStart(selected, count)}>
        Start
      </button>
    </>
  );
}
