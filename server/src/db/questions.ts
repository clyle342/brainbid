import type { Db } from "./database";
import type { QuestionRow, QuestionStatus, SeedQuestion } from "./questionTypes";

export interface InsertSummary {
    inserted: number;
    skippedDuplicates: number;
}

//saves quizzes and skips already done quizzes
export function insertQuestions (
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

    const insertAll = db.transaction((items: SeedQuestion[]) => {
        for (const question of items) {
            const [wrong1, wrong2, wrong3] = question.wrong;
            const result = insert.run({
                topic: question.topic,
                difficulty: question.difficulty,
                prompt: question.prompt,
                correct: question.correct,
                wrong1,
                wrong2,
                wrong3,
                source_url: question.source_url,
                source_license: question.source_license,
                status,
            });
            inserted += result.changes;
        }
    });

    insertAll(questions);
    return { inserted, skippedDuplicates: questions.length - inserted };
}

export interface QuestionFilter {
    status: QuestionStatus;
    topics?: string[];
}

export function getQuestions(db: Db, filter: QuestionFilter): QuestionRow[] {
    const conditions = ["status = ?"];
    const params: string[] = [filter.status];

    if (filter.topics !== undefined && filter.topics.length > 0) {
        const placeholders = filter.topics.map(() => "?").join(", ");
        conditions.push(`topic IN (${placeholders})`);
        params.push(...filter.topics);
    }

    const sql = `SELECT * FROM questions WHERE ${conditions.join(" AND ")} ORDER BY id`;
    return db.prepare(sql).all(...params) as QuestionRow[];
}

export function getQuestionById(db: Db, id: number): QuestionRow | undefined {
    return db.prepare("SELECT * FROM questions WHERE id = ?").get(id) as QuestionRow | undefined;
}

export interface TopicCount {
    topic: string;
    count: number;
}

export function countByTopic(db: Db, status: QuestionStatus): TopicCount[] {
    return db
        .prepare("SELECT topic, COUNT(*) AS count FROM questions WHERE status = ? GROUP BY topic ORDER BY topic")
        .all(status) as TopicCount[];
}

// status stage mover
export function setStatus(db: Db, ids: number[], status: QuestionStatus): number {
    if (ids.length === 0) return 0;
    const placeholder = ids.map(() => "?").join(", ");
    const result = db
        .prepare(`UPDATE questions SET status = ? WHERE id IN (${placeholder})`)
        .run(status, ...ids);
    return result.changes;
}