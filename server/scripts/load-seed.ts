import { readFileSync } from "node:fs";
import { openDatabase } from "../src/db/database";
import { countByTopic, insertQuestions } from "../src/db/questions";
import type { SeedQuestion } from "../src/db/questionTypes";
import { validateSeedQuestion } from "../src/db/seedValidation";

const SEED_FILE = 'data/seed-questions.json';
const DB_FILE = 'brainbid.db';

//read the file
const raw: unknown = JSON.parse(readFileSync(SEED_FILE, 'utf-8'));
if (!Array.isArray(raw)) {
    console.error (`${SEED_FILE} must contain a list of questions.`);
    process.exit(1);
}

//check every questions and collect the problems
const valid: SeedQuestion[] = [];
const problems: string[] = [];
raw.forEach((item, index) => {
    const result = validateSeedQuestion (item);
    if (result.ok) {
        valid.push(result.question);
    } else {
        result.errors.forEach((message) => problems.push (`question ${index + 1}: ${message}`));
    }
});

if (problems.length > 0) {
    console.error ('The seed file has problems, so nothing was saved:');
    problems.forEach((problem) => console.error (' ' + problem));
    process.exit(1);
}

//save
const db = openDatabase(DB_FILE);
const summary = insertQuestions (db, valid, 'live');
console.log (`Saved ${summary.inserted} new questions (${summary.skippedDuplicates} were already there).`);
for (const row of countByTopic (db, 'live')) {
    console.log (` ${row.topic}: ${row.count}`);
}

db.close();