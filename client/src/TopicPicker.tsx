import { useState } from "react";
import { countQuestions, toggleTopic } from "./topics";
import type { TopicCount } from "./types";

interface Props {
    topics: TopicCount[],
    onStart: (selected: string[]) => void;
}

export function TopicPicker ({topics, onStart}: Props) {
    const [selected, setSelected] = useState<string[]>([]);
    const gameLength = Math.min(10, countQuestions(topics, selected));

    return (
        <>
        <h1>What do you want to know?</h1>

        <p>Pick your topics, or be surprised!</p>

        <div className="topics">
            {topics.map(({topic}) => (
                <button
                    key={topic}
                    className='topic'
                    aria-pressed={selected.includes(topic)}
                    onClick={() => setSelected(toggleTopic(selected, topic))}
                    >
                        {topic}
                </button>
            ))}
        </div>
        <p>Questions in this game: {gameLength}</p>
        <button className="start" onClick={() => onStart (selected)}>
            Start
        </button>
        </>
    );
}