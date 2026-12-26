import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { Db } from '../src/db/database';
import { countByTopic } from '../src/db/questions';
import type {
  AnswerResult,
  NextResult,
  ResultsResult,
  SoloService,
  StartResult,
} from '../src/solo/soloService';
import { GAME_LENGTHS } from '../src/engine';

type Reason = Extract <
StartResult | AnswerResult | NextResult | ResultsResult,
{ok: false}
> ['reason'];

const STATUS_FOR: Record <Reason, number> = {
    unknown_option: 400,
    no_questions: 404,
    game_not_found: 404,
    already_answered: 409,
    wrong_question: 409,
    not_answered_yet: 409,
    not_finished: 409,
}

const startBody = z.object({
    topics: z.array(z.string()).max(100).optional(),
  count: z.number().refine((n) => GAME_LENGTHS.includes(n)).optional(),
});
const answerBody = z.object ({questionId: z.string(), optionId: z.string().nullable() });

function refuse (res: Response, reason: Reason) {
    res.status (STATUS_FOR[reason]).json({error: reason});
}

function badRequest (res: Response) {
    res.status (400).json({error: 'bad_request'});
}

export function createApp ({db, service}: {db: Db; service: SoloService}) {
    const app = express();
    app.use (express.json());

    app.get ('/api/topics', (_req, res) => {
        res.json(countByTopic(db, 'live'));
    });

    app.post ('/api/solo', (req, res) => {
    const body = startBody.safeParse(req.body);
    if (!body.success) return badRequest(res);

    const result = service.start(body.data.topics, body.data.count);
    if (!result.ok) return refuse(res, result.reason);
    res.status(201).json(result.step);
    });

  app.post('/api/solo/:gameId/answer', (req, res) => {
    const body = answerBody.safeParse(req.body);
    if (!body.success) return badRequest(res);

    const result = service.answer(req.params.gameId, body.data.questionId, body.data.optionId);
    if (!result.ok) return refuse(res, result.reason);
    res.json(result.reveal);
  });

  app.post('/api/solo/:gameId/next', (req, res) => {
    const result = service.next(req.params.gameId);
    if (!result.ok) return refuse(res, result.reason);
    res.json(result.step);
  });

  app.get('/api/solo/:gameId/results', (req, res) => {
    const result = service.results(req.params.gameId);
    if (!result.ok) return refuse(res, result.reason);
    res.json(result.results);
  });

  // Express knows this is the error handler because it has four parameters. It must come last.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof SyntaxError) return badRequest(res);
    console.error(error); // the details stay on the server
    res.status(500).json({ error: 'server_error' });
  });

  return app;
}