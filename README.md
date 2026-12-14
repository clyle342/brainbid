# Brainbid

An online trivia game where you choose the topics you want to be tested on, play solo, or invite friends to find out who knows more.

> **Status: early development.** The game engine is built and tested. The question database, the playable web app, and multiplayer rooms are next. See the [roadmap](#roadmap).

## Features

**Planned for the first release (MVP)**

- Knowledge Test mode: 10 multiple-choice questions, 15 seconds each
- Solo play, or invite friends with a link or short room code (nickname only, no account needed)
- Pick your own topics, from general knowledge to pop culture, or choose Surprise me
- Results screen with a ranking and your accuracy per topic
- A Report this question button to help keep questions accurate
- Works in the browser on phones and laptops

**Later**

- Confidence Auction mode: bet points on how sure you are before seeing the question
- Bots, typed answers, accounts, ratings, daily challenges, audio and image questions

## How a game works

1. Choose topics and start a solo game, or create a room and share the link.
2. Every player sees the same question at the same time and has 15 seconds to answer.
3. The server scores each answer: 100 points for a correct, on-time answer, otherwise 0.
4. After 10 questions, you see the final ranking and how well you did in each topic.

Ties are broken by the lower total answer time on correct answers. Players with equal points and equal time share a rank.

## Architecture

```
Browser (React app)  <-- live messages (WebSocket) + requests -->  Server (Node.js)
                                                                     - rooms and timers
                                                                     - scoring (game engine)
                                                                     - picks questions
                                                                          |
                                                                          v
                                                                  SQLite (questions)
```

<img width="2561" height="816" alt="Quiz Game Flow and Architecture" src="https://github.com/user-attachments/assets/41e47815-92af-415e-8b0b-e0df347da01f" />

Key design decisions:

- **The server is authoritative.** It measures answer times, scores answers, and never sends the correct answer to a player before the reveal.
- **The game engine is pure logic.** It has no network, database, or screen code, so it is fast to test and easy to reuse for future game modes.
- **Functions return new objects** instead of changing existing ones, which keeps the engine predictable.

## Tech stack

| Area | Technology |
|---|---|
| Language | TypeScript |
| Server | Node.js, Express, Socket.IO |
| Web app | React, Vite |
| Database | SQLite (better-sqlite3) |
| Validation | zod |
| Tests | Vitest |

## Project structure

```
brainbid/
  PLAN.md            project plan, rules, flowcharts, and decision log
  README.md          this file
  server/
    src/
      engine/        pure game logic and its tests
      db/            database code (coming in Milestone 2)
      sockets/       real-time rooms (coming in Milestone 6)
    scripts/         one-off scripts, such as the question import
  client/            React web app
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) (LTS version)
- [Git](https://git-scm.com)

Check them with:

```
node --version
npm --version
git --version
```

### Install

```
git clone https://github.com/clyle342/brainbid.git
cd brainbid

cd server
npm install
cd ..

cd client
npm install
cd ..
```

### Run the tests

```
cd server
npm test
```

You should see all engine tests passing (currently 24).

To check types without running anything:

```
npm run typecheck
```

### Run the apps

Server:

```
cd server
npm run dev
```

Web app (in a second terminal):

```
cd client
npm run dev
```

Then open the address the web app prints (usually http://localhost:5173).

## Testing

The game engine is built tests first. The tests cover scoring, the 15-second time limit and its exact boundary, rejected duplicate and late answers, ranking with ties, and a full simulated 10-question game. Each test is written as a plain-English rule, so a failure tells you which rule broke.

## Roadmap

- [x] Project setup
- [x] Game engine and logic tests
- [ ] Question database and import script
- [ ] Question selection (no repeats, topic variety)
- [ ] Solo game in the browser
- [ ] Results screen with accuracy per topic
- [ ] Rooms and real-time multiplayer
- [ ] Polish: Report button, error messages, mobile layout
- [ ] Playtesting
- [ ] Deployment

The detailed plan, game rules, and decision log live in [[PLAN.md](https://github.com/clyle342/brainbid/blob/9c89c012d3a7d2182f10ba6393fb1dd311006b16/plan.md)](PLAN.md).

## Questions and content

Questions will come from open datasets and hand-written entries, and each one will record its source and license. Sources that require attribution (such as Open Trivia DB, which is licensed under CC BY-SA 4.0) will be credited in the app. Question content follows these principles: verifiable facts only, no opinions or rumors, and nothing about the private lives of real people.

## Contributing

This is currently a personal learning project. Suggestions and bug reports are welcome through GitHub issues.

## License

Not yet chosen. Until a license is added, all rights are reserved
