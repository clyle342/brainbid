import type {AddressInfo} from 'node:net';
import type {Server} from 'node:http';
import {afterEach, describe, expect, it} from 'vitest';
import {openDatabase} from '../src/db/database';
import {insertQuestions} from '../src/db/questions';
import type {SeedQuestion} from '../src/db/questionTypes';
import {createSoloService} from '../src/solo/soloService';
import {createApp} from './app';

const rows: SeedQuestion[] = ['One?', 'Two?'].map((prompt) => ({
    topic: 'Music',
    difficulty: 'easy',
    prompt,
    correct: 'right',
    wrong: ['wrong1', 'wrong2', 'wrong3'],
    source_url: null,
    source_license: 'original'
}));

let server: Server | undefined;

afterEach (() => {
    server?.close();
    server = undefined;
});

//starts a real server
async function startServer(breakService=false, seed =rows) {
    const db = openDatabase();
    insertQuestions(db, seed, 'live');
    const service = createSoloService({db});
    if (breakService) {
        service.start = () => {
            throw new Error ('secrete database details');
        };
    }

    const running = createApp ({db, service}).listen(0);
    server = running;
    await new Promise ((resolve) => {running.once ('listening', resolve)     
    })
    const {port} = running.address () as AddressInfo;

    return async (method: 'GET' | 'POST', path: string, body?: unknown) => {
        const response = await fetch (`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      // A string is sent exactly as it is, so a test can send broken JSON.
      body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as any };
  };
}

const rightOption = (step: any): string =>
  step.question.options.find((option: any) => option.text === 'right').id;

describe('GET /api/topics', () => {
  it('lists the live topics with their question counts', async () => {
    const send = await startServer();
    expect(await send('GET', '/api/topics')).toEqual({
      status: 200,
      body: [{ topic: 'Music', count: 2 }],
    });
  });
});

describe('POST /api/solo', () => {
  it('creates a game and sends question 1 without the answer', async () => {
    const send = await startServer();
    const { status, body } = await send('POST', '/api/solo', { topics: ['Music'] });
    expect(status).toBe(201);
    expect(body.questionNumber).toBe(1);
    expect(JSON.stringify(body)).not.toContain('correct');
  });

  it('answers 400 when topics is not a list', async () => {
    const send = await startServer();
    expect(await send('POST', '/api/solo', { topics: 'Music' })).toEqual({
      status: 400,
      body: { error: 'bad_request' },
    });
  });

  it('answers 404 when no question matches', async () => {
    const send = await startServer();
    expect(await send('POST', '/api/solo', { topics: ['Cooking'] })).toEqual({
      status: 404,
      body: { error: 'no_questions' },
    });
  });

  it ('makes a game with the number of questions asked for', async () => {
    const eight = Array.from({length: 8}, (_, index) => ({ ...rows[0]!, prompt: `Question ${index}?`}));
    const send = await startServer(false, eight);
    const {status, body} = await send ('POST', '/api/solo', {count: 5});
    expect(status).toBe(201);
    expect(body.totalQuestions).toBe(5);
  });

  it('answers 400 to a number of questions we do not offer', async () => {
    const send = await startServer();
    for (const count of [0, 7, 1_000_000, '10']) {
      expect(await send('POST', '/api/solo', {count})).toEqual({
        status: 400,
        body: {error: 'bad_request'},
      });
    }
  });
});

describe('playing a game', () => {
  it('goes from start to results', async () => {
    const send = await startServer();
    let step = (await send('POST', '/api/solo', {})).body;
    const game = `/api/solo/${step.gameId}`;

    while (step.kind === 'question') {
      const answer = { questionId: step.question.id, optionId: rightOption(step) };
      const reveal = await send('POST', `${game}/answer`, answer);
      expect(reveal.status).toBe(200);
      expect(reveal.body.outcome).toBe('correct');
      step = (await send('POST', `${game}/next`)).body;
    }

    expect(step.points).toBe(200);
    expect(await send('GET', `${game}/results`)).toEqual({ status: 200, body: step });
  });

  it('accepts null as "ran out of time", but refuses a missing optionId', async () => {
    const send = await startServer();
    const step = (await send('POST', '/api/solo', {})).body;
    const path = `/api/solo/${step.gameId}/answer`;
    expect(await send('POST', path, { questionId: step.question.id })).toEqual({
      status: 400,
      body: { error: 'bad_request' },
    });
    const reveal = await send('POST', path, { questionId: step.question.id, optionId: null });
    expect(reveal.body.outcome).toBe('no_answer');
  });

  it('answers 409 to a second answer', async () => {
    const send = await startServer();
    const step = (await send('POST', '/api/solo', {})).body;
    const answer = { questionId: step.question.id, optionId: 'a' };
    await send('POST', `/api/solo/${step.gameId}/answer`, answer);
    expect(await send('POST', `/api/solo/${step.gameId}/answer`, answer)).toEqual({
      status: 409,
      body: { error: 'already_answered' },
    });
  });

  it('answers 404 for a game that does not exist', async () => {
    const send = await startServer();
    const notFound = { status: 404, body: { error: 'game_not_found' } };
    expect(await send('POST', '/api/solo/nope/next')).toEqual(notFound);
    expect(await send('GET', '/api/solo/nope/results')).toEqual(notFound);
  });
});

describe('when something goes wrong', () => {
  it('answers 400 to broken JSON', async () => {
    const send = await startServer();
    expect(await send('POST', '/api/solo', '{ "topics": ')).toEqual({
      status: 400,
      body: { error: 'bad_request' },
    });
  });

  it('answers 500 without leaking details when the server has a bug', async () => {
    const send = await startServer(true);
    expect(await send('POST', '/api/solo', {})).toEqual({
      status: 500,
      body: { error: 'server_error' },
    });
  });
});