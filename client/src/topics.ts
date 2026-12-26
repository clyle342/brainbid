import type { TopicCount } from "./types";

//returns the topic if it is missing and removes it if its there
export function toggleTopic (selected: string[], topic: string): string[] {
    if (selected.includes(topic)) return selected.filter((item) => item !== topic);
    return [...selected, topic];
}

//nothing selected means 'all topic' the same rule the server uses
export function countQuestions (topics: TopicCount[], selected: string []): number {
    return topics
    .filter ((item) => selected.length === 0 || selected.includes (item.topic))
    .reduce ((total, item) => total +item.count, 0);
}

// The lengths a player can choose. Must match GAME_LENGTHS on the server.
export const GAME_LENGTHS = [5, 10, 15, 20];

// A game cannot be longer than the number of questions we have.
export function gameLength(topics: TopicCount[], selected: string[], wanted: number): number {
  return Math.min(wanted, countQuestions(topics, selected));
}
