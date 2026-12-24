import { shuffle } from "../db/gameQuestion";
import type { QuestionRow } from "../db/questionTypes";
import { QUESTIONS_PER_GAME } from "../engine/rules";

export interface SelectionOptions {
    count?: number;
    maxInARow?: number;
    random?: () => number;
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

//choose WHICH quizzes taking turns btw topics-equality
function pickEvenly (candidates: QuestionRow[], count: number, random: () => number): QuestionRow[] {
    const queues = shuffle (groupByTopic (candidates), random).map ((queue) => shuffle(queue.items, random));

    const picked: QuestionRow[] = [];
    while (picked.length < count && queues.some ((queue) => queue.length > 0)) {
        for (const queue of queues) {
            if (picked.length >= count) break;
            const next = queue.shift();
            if (next !== undefined) picked.push(next);
        }
    }
    return picked;
}

// Step 2: decide the ORDER, so the same topic does not appear too many times in a row.
function arrange(rows: QuestionRow[], maxInARow: number, random: () => number): QuestionRow[] {
  const queues = groupByTopic(rows).map((queue) => ({ topic: queue.topic, items: shuffle(queue.items, random) }));

  const result: QuestionRow[] = [];
  let lastTopic = '';
  let runLength = 0;

  while (result.length < rows.length) {
    const available = queues.filter((queue) => queue.items.length > 0);

    // Topics we may use next without breaking the "in a row" limit.
    const allowed = available.filter((queue) => !(queue.topic === lastTopic && runLength >= maxInARow));
    // If every topic is blocked (only one topic left), we have no choice but to continue it.
    const choices = allowed.length > 0 ? allowed : available;

    // Prefer the topic with the most questions left. That keeps the others from getting stuck at the end.
    const most = Math.max(...choices.map((queue) => queue.items.length));
    const best = choices.filter((queue) => queue.items.length === most);
    const chosen = best[Math.floor(random() * best.length)] as TopicQueue;

    result.push(chosen.items.shift() as QuestionRow);

    if (chosen.topic === lastTopic) {
      runLength++;
    } else {
      lastTopic = chosen.topic;
      runLength = 1;
    }
  }
  return result;
}

// Picks the questions for one game from the live questions the player's topics allow.
// Returns FEWER than "count" questions if there are not enough. The caller decides what to do then.
export function selectQuestions(candidates: QuestionRow[], options: SelectionOptions = {}): QuestionRow[] {
  const count = options.count ?? QUESTIONS_PER_GAME;
  const maxInARow = Math.max(1, options.maxInARow ?? 2);
  const random = options.random ?? Math.random;

  return arrange(pickEvenly(candidates, count, random), maxInARow, random);
}