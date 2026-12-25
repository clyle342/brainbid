export interface TopicCount {
    topic: string;
    count: number;
}

export interface QuestionStep {
    kind: 'question';
    gameId: string;
    questionNumber: number;
    totalQuestions: number;
    timeLimitMs: number;
    question: {
        id: string;
        topic: string;
        prompt: string;
        options: { id: string; text: string } []
    };
}