import { CONNREFUSED } from "node:dns";
import type { Question } from "../engine/types";
import type { QuestionRow } from "./questionTypes";
import { string } from "zod";

export interface PublicOption {
    id: string;
    text: string;
}

//what players will see
export interface PublicQuestion {
    id: string;
    topic: string;
    prompt: string;
    options: PublicOption[];
}

//quizzes on the server
export interface GameQuestion {
    engine: Question;
    publicView: PublicQuestion;
}

const OPTION_IDS = ['a', 'b', 'c', 'd'];

//Fisher-Yates shuffle algo
export function shuffle <T> (items: T[], random: () => number = Math.random): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor (random () * (i + 1));
        const temp = result [i] as T;
        result [i] = result [j] as T;
        result [j] = temp;
    }
    return result;
}

export function buildGameQuestion (row: QuestionRow, random: () => number =Math.random): GameQuestion {
    const choices = shuffle (
        [
            {text: row.correct, isCorrect: true},
            {text: row.wrong1, isCorrect: false},
            {text: row.wrong2, isCorrect: false},
            {text: row.wrong3, isCorrect: false},
        ],
        random,
    );

    const options: PublicOption [] = choices.map ((choice, index) => ({
        id: OPTION_IDS[index] as string,
        text: choice.text,
    }));

    const correctIndex = choices.findIndex((choice) => choice.isCorrect);
    const correctOptionId = OPTION_IDS[correctIndex] as string;

    return {
        engine: {id: String(row.id), correctOptionId},
        publicView: {id: String (row.id), topic: row.topic, prompt: row.prompt, options},
    }
}