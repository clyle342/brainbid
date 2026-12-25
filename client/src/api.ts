import type { QuestionStep, TopicCount } from "./types";

async function request <T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch (path, options);
    const body = await response.json().catch(() => null); //null if the reply is not json
    if (!response.ok || body === null) throw new Error (body?.error ?? 'server_unreachable');
    return body as T;
}

export function getTopics (): Promise<TopicCount[]> {
    return request ('/api/topics');
}

export function startGame (topics: string[]): Promise<QuestionStep> {
    return request ('/api/solo', {
        method: 'POST',
        headers: {"Content-Type": 'application/json'},
        body: JSON.stringify({topics})
    });
}