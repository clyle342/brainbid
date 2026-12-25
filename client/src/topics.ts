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