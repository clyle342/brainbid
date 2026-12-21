import type { Db } from "./database";
import type { QuestionStatus, SeedQuestion } from "./questionTypes";

export interface InsertSummary {
    inserted: number;
    skippedDuplicates: number;
}

// Saves quizzes and skips already done quizzes.
export function insertQuestions(
    db: Db,
    questions: SeedQuestion[],
    status: QuestionStatus = "staging",
): InsertSummary {
    const insert = db.prepare(
        `INSERT OR IGNORE INTO questions
        (topic, difficulty, prompt, correct, wrong1, wrong2, wrong3, source_url, source_license, status)
        VALUES
        (@topic, @difficulty, @prompt, @correct, @wrong1, @wrong2, @wrong3, @source_url, @source_license, @status)`,
    );

    let inserted = 0;

    for (const question of questions) {
        const result = insert.run({
            topic: question.topic,
            difficulty: question.difficulty,
            prompt: question.prompt,
            correct: question.correct,
            wrong1: question.wrong1,
            wrong2: question.wrong2,
            wrong3: question.wrong3,
            source_url: question.source_url,
            source_license: question.source_license,
            status,
        });

        inserted += result.changes;
    }

    return {
        inserted,
        skippedDuplicates: questions.length - inserted,
    };
}
