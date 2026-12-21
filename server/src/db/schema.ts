//db layout

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS  questions (
id INTEGER PRIMARY KEY,
topic TEXT NOT NULL,
difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
prompt TEXT NOT NULL UNIQUE,
correct TEXT NOT NULL,
wrong1 TEXT NOT NULL,
wrong2 TEXT NOT NULL,
wrong3 TEXT NOT NULL,
source_url TEXT,
source_license TEXT NOT NULL,
status TEXT NOT NULL DEFAULT 'staging' CHECK (status IN ('staging', 'live', 'retired')),
times_shown INTEGER NOT NULL DEFAULT 0,
times_correct INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reports (
id INTEGER PRIMARY KEY,
question_id INTEGER NOT NULL REFERENCES questions(id),
reason TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_status_topic ON questions (status, topic);
`