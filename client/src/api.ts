import type { QuestionStep, Reveal, SoloResults, TopicCount } from "./types";

async function request <T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch (path, options);
    const body = await response.json().catch(() => null); //null if the reply is not json
    if (!response.ok || body === null) throw new Error (body?.error ?? 'server_unreachable');
    return body as T;
}

export function getTopics (): Promise<TopicCount[]> {
    return request ('/api/topics');
}

export function startGame (topics: string[], count: number): Promise<QuestionStep> {
    return request ('/api/solo', {
        method: 'POST',
        headers: {"Content-Type": 'application/json'},
        body: JSON.stringify({topics, count}),
    });
}

//optionId is null when the player rans out of time
export function sendAnswer(gameId: string, questionId: string, optionId: string | null): Promise<Reveal> {
    return request (`/api/solo/${gameId}/answer`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({questionId, optionId}),
    });
}

export function nextStep (gameId: string): Promise<QuestionStep | SoloResults> {
    return request (`/api/solo/${gameId}/next`, {method: 'POST'})
}