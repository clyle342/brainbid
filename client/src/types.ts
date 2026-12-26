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

export type Outcome ='correct' | 'wrong' | 'too_late' | 'no_answer';

export interface Reveal {
    outcome: Outcome;
    correctOptionId: string;
    chosenOptionId: string | null;
    timeTakenMs: number;
    pointsEarned: number;
    totalPoints: number;
    isLastQuestion: boolean
}

export interface SoloResults {
    kind: 'results';
    gameId: string;
    points: number;
    correctCount: number;
    totalQuestions: number;
}