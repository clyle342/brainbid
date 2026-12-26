import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextStep, sendAnswer, startGame } from './api';

// Replaces the browser's fetch with a fake that always gives this reply.
function fakeFetch(status: number, body: string) {
  const fake = vi.fn(async (_path: string, _options?: RequestInit) => new Response(body, { status }));
  vi.stubGlobal('fetch', fake);
  return fake;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('startGame', () => {
  it('sends the chosen topics to the server', async () => {
    const fake = fakeFetch(201, '{}');
    await startGame(['Music'], 5);
    const [path, options] = fake.mock.calls[0]!;
    expect(path).toBe('/api/solo');
    expect(options?.method).toBe('POST');
    expect(options?.body).toBe('{"topics":["Music"],"count":5}');
  });

  it('throws the reason when the server refuses', async () => {
    fakeFetch(404, '{"error":"no_questions"}');
    await expect(startGame(['Cooking'], 10)).rejects.toThrow('no_questions');
  });

  it('throws a clear reason when the server is not running', async () => {
    fakeFetch(500, '');
    await expect(startGame([], 10)).rejects.toThrow('server_unreachable');
  });

  it('throws a clear reason when the reply is a web page instead of JSON', async () => {
    fakeFetch(200, '<!doctype html>');
    await expect(startGame([], 10)).rejects.toThrow('server_unreachable');
  });
});

describe('sendAnswer', () => {
  it('sends the question and the chosen option', async () => {
    const fake = fakeFetch(200, '{}');
    await sendAnswer('game1', '42', 'b');
    const [path, options] = fake.mock.calls[0]!;
    expect(path).toBe('/api/solo/game1/answer');
    expect(options?.method).toBe('POST');
    expect(options?.body).toBe('{"questionId":"42","optionId":"b"}');
  });

  it('sends null when the player ran out of time', async () => {
    const fake = fakeFetch(200, '{}');
    await sendAnswer('game1', '42', null);
    expect(fake.mock.calls[0]![1]?.body).toBe('{"questionId":"42","optionId":null}');
  });
});

describe('nextStep', () => {
  it('asks the server for the next question', async () => {
    const fake = fakeFetch(200, '{}');
    await nextStep('game1');
    const [path, options] = fake.mock.calls[0]!;
    expect(path).toBe('/api/solo/game1/next');
    expect(options?.method).toBe('POST');
  });
});