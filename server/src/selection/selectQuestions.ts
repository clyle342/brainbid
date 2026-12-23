import { number } from "zod";
import { shuffle } from "../db/gameQuestion";
import type { QuestionRow } from "../db/questionTypes";
import { QUESTIONS_PER_GAME } from "../engine/rules";
import { Question } from "../engine";

export inteface SelectionOptions{
    count?: number;
    maxInARow: number;
    random?: => number;
}

interface TopicQueue {
    topic: string;
    items: QuestionRow[];
}

//Puts quizzes into oe list per topic
function groupByTopic(rows: QuestionRow[]): TopicQueue[] {
    const groups = new Map<string, QuestionRow[]>();
    for (const row of rows) {
        const group = groups.get(row.topic);
        if (group === undefined) {
            groups.set(row.topic, [row]);
        } else {
            group.push(row);
        }
    }
    return [...groups.entries()].map(([topic, items]) => ({topic, items}));
}

