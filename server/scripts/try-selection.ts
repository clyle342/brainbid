import { openDatabase } from '../src/db/database';
import { getQuestions } from '../src/db/questions';
import { selectQuestions } from '../src/selection/selectQuestions';

// Usage: npm run try-selection -- Science Music
// With no topics it uses every topic.
const topics = process.argv.slice(2);

const db = openDatabase('brainbid.db');
const candidates = getQuestions(db, { status: 'live', topics });
const chosen = selectQuestions(candidates);

console.log(`Topics: ${topics.length > 0 ? topics.join(', ') : 'all'} | available: ${candidates.length} | chosen: ${chosen.length}`);
chosen.forEach((row, index) => {
  console.log(`${String(index + 1).padStart(2)}. [${row.topic}] ${row.prompt}`);
});
db.close();