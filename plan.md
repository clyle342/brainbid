# PLAN.md: Brainbid (working name)

> Replace "Brainbid" everywhere if you choose a different name.
> This file is the project's memory. Keep it updated after every milestone, and tell your coding agent to read it at the start of every session.

## 1. What we are building

An online trivia game where players choose the topics they want to be tested on, play solo, or invite friends to see who knows more.

**The MVP proves one idea:** people enjoy choosing a topic, testing their knowledge, and challenging friends.

### In scope (MVP)

- Knowledge Test mode, multiple choice (4 options)
- 10 questions per game, 15 seconds each
- Solo play and invite-a-friend rooms (link or short code, nickname only, no accounts)
- Topic selection (6-8 categories, about 150 questions each) plus a Surprise me option
- Results screen: ranking and accuracy per topic
- A Report this question button
- Works in the browser on phones and laptops

### Out of scope (for now)

- Confidence Auction mode (wagers, tokens, All-In final round)
- Bots, typed answers, accounts, ratings, streaks, leaderboards
- Audio or image questions, community submissions, localization, monetization

### Definition of done (MVP)

1. A stranger can open the link on a phone and finish a solo game without help.
2. Three people on different devices can join one room and play the same 10 questions at the same time.
3. Scores and rankings are correct, and the correct answer is never visible in the browser before the reveal.
4. All logic tests pass.
5. At least 1,000 reviewed questions are live.
6. The game is deployed at a public web address.

## 2. Tech stack

| Piece | Choice |
|---|---|
| Language | TypeScript (server, game logic, web app) |
| Server | Node.js + Express + Socket.IO |
| Web app | React + Vite |
| Database | SQLite (better-sqlite3) for the MVP |
| Validation | zod |
| Tests | Vitest |
| Version control | Git + GitHub |
| Later (AWS track) | Postgres, Redis, AWS services (see section 12) |

### Folder structure

```
brainbid/
  PLAN.md
  server/
    src/
      engine/      pure game logic, no network, no database (Milestone 1)
      db/          database code (Milestone 2)
      sockets/     real-time rooms (Milestone 6)
      index.ts     server entry point
    scripts/       one-off scripts, such as the question import
  client/          React web app
```

## 3. Game rules (decisions)

| Decision | Rule |
|---|---|
| Points | 100 for a correct, on-time answer; 0 otherwise |
| Time limit | 15,000 ms per question. Exactly 15,000 ms is on time; 15,001 ms is late. |
| Late answers | Recorded, but score 0 and add no time |
| Reveal | 5 seconds after each question |
| Answers | First answer per player per question counts; later ones are rejected |
| No answer | Counts as wrong: 0 points, no time added |
| Invalid time | Negative or non-numeric times are rejected |
| Time used for ties | Sum of answer times of scoring answers only |
| Ranking | More points first. Equal points: lower total time first. Still equal: shared rank and the next rank is skipped (1, 1, 3). |
| Correct count | Counts answers that earned points |
| Early finish | The round ends as soon as every connected player has answered |
| Game over | After the last question has been resolved |
| Room size | Maximum 8 players |
| Nicknames | 2-16 characters, unique inside the room |
| Host leaves | Next player becomes host |
| Disconnect | 30-second grace period to rejoin |
| Idle rooms | Deleted after 30 minutes of inactivity |
| Same questions | Every player in a game gets the same questions; only option order may differ |

All times are measured by the **server**, never by the player's device.

## 4. Flowcharts

### Chart A: player journey

```
HOME
 |-- Solo ---------> Pick topics ----------------------------------------+
 |-- Create room --> Pick topics + settings -> Lobby (share link) --------+
 |                                             Host presses Start         |
 '-- Join room ----> Enter code + nickname -> Lobby (wait for host) -----+
                                                                          |
                                                                          v
                                                     GAME: 10 questions (chart B)
                                                                          |
                                                                          v
                                                RESULTS: ranking + accuracy per topic
                                                                          |
                                                                          v
                                                            Play again   or   Home
```

### Chart B: one question round

```
Server picks the next question
   |
   v
Send question + 4 options (NO correct answer) to all players, start 15s timer
   |
   v
Wait for answers
   |-- everyone answered OR timer ended? -- no --> keep waiting
   | yes
   v
Score each player (correct and on time = 100, otherwise 0)
   |
   v
Send reveal: correct option, points, current ranking (5 seconds)
   |
   v
More questions? -- yes --> back to the top
   | no
   v
Send final results
```

### Chart C: system parts

```
Browser (React app)  <-- live messages (WebSocket) + requests -->  Server (Node.js)
                                                                     - rooms and timers
                                                                     - scoring (engine)
                                                                     - picks questions
                                                                          |
                                                                          v
                                                                  SQLite (questions)
```

**Room states:** LOBBY -> QUESTION -> REVEAL -> (back to QUESTION, or FINISHED)

## 5. Engine design (Milestone 1)

Pure functions in `server/src/engine`. No network, no database, no screens.

| File | Job |
|---|---|
| types.ts | Shapes of the data (Player, Question, Answer, Round, Game, results) |
| rules.ts | Rule numbers (points, time limit, questions per game) |
| scoring.ts | `isLate`, `scoreAnswer` |
| round.ts | `startRound`, `closeRound`, `submitAnswer`, `resolveRound` |
| ranking.ts | `rankPlayers` |
| game.ts | `createPlayer`, `createGame`, `finishRound`, `isGameOver` |
| index.ts | One front door that re-exports everything |

**Engine principles**

1. **Never change objects in place.** Functions return new objects (immutability).
2. **The server never trusts the client.** It validates every input and measures time itself.
3. **The correct answer never leaves the server** before the reveal.
4. **Tests come first** for logic.

### Logic test cases (all must pass)

1. Correct and on time gives 100
2. Wrong gives 0
3. Correct but late gives 0
4. 15,000 ms is on time, 15,001 ms is late
5. A first answer is accepted
6. A second answer from the same player is rejected and the first is kept
7. An answer from an unknown player is rejected
8. An answer after the round has closed is rejected
9. Correct players gain 100 and their correct count goes up by 1
10. A player who did not answer gets 0 and no time added
11. Total time only increases for correct, on-time answers
12. If everyone is wrong, nobody gains points
13. Players are ordered by points, highest first
14. Equal points: the lower total time ranks higher
15. Equal points and equal time share a rank, and the next rank is skipped
16. One player gets rank 1
17. An empty list gives an empty result with no crash
18. The original list is not changed by ranking
19. Game over is false before the last question and true after it
20. A full 10-question game with known answers produces the expected final scores
21. (Extra) Negative or non-numeric times are rejected

## 6. Data model (Milestone 2)

```sql
CREATE TABLE questions (
  id INTEGER PRIMARY KEY,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  prompt TEXT NOT NULL,
  correct TEXT NOT NULL,
  wrong1 TEXT NOT NULL,
  wrong2 TEXT NOT NULL,
  wrong3 TEXT NOT NULL,
  source_url TEXT,
  source_license TEXT,
  status TEXT NOT NULL DEFAULT 'staging',   -- staging, live, or retired
  times_shown INTEGER DEFAULT 0,
  times_correct INTEGER DEFAULT 0
);

CREATE TABLE reports (
  id INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL,
  reason TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

**Question sources (MVP):** Open Trivia DB (check the current license terms and show attribution), plus a few hand-written questions. Later: Wikidata, MusicBrainz, community submissions.

**Quality checks before a question goes live**

- The answer is verifiable and not an opinion or rumor.
- Exactly one option is correct, and the wrong options are plausible.
- Nothing that will quickly go out of date.
- No questions about private lives, health, or allegations about real people.
- The topic label matches the content.

## 7. Real-time messages (Milestone 6)

| Direction | Messages |
|---|---|
| Browser to server | create room, join room, start game, submit answer |
| Server to browser | room updated (player list), show question, answers received count, reveal, game over, error |

## 8. Milestones

- [x] **0. Project setup:** repo, server and client folders
- [x] **1. Game engine and logic tests**
- [ ] **2. Questions and database:** import script, 1,000+ staged questions
- [x] **3. Question selection:** no repeats, topics respected, no more than 2 in a row from one topic, shuffled options
- [x] **4. Solo game in the browser**
- [ ] **5. Results screen:** ranking and accuracy per topic
- [ ] **6. Rooms and real-time multiplayer**
- [ ] **7. Polish and safety:** Report button, error messages, mobile layout, attribution page, privacy notice, terms
- [ ] **8. Testing and playtest:** 10-20 real people
- [ ] **9. Deploy**
- [ ] **10. Launch small and measure**

## 9. Rules for working with the coding agent

Read these at the start of every session.

1. **I am learning to code.** Explain what you are doing in plain language, and explain new words.
2. **Small steps.** One feature per request. Do not make big rewrites I did not ask for.
3. **Plan first.** Describe your plan and wait for my approval before writing code.
4. **Tests first for logic.** Write the tests, show them failing, then write the code.
5. **Do not change a test without telling me why.**
6. **Ask before installing a new library,** and say what it is for.
7. **Never put passwords or keys in code.** Use a .env file listed in .gitignore.
8. **Follow the engine principles in section 5.**
9. **After each working step,** remind me to commit.
10. **Update this file** when a decision changes.

## 10. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-14 | One main language (TypeScript) and SQLite for the MVP | Less to install and learn as a beginner. Python and Postgres can come later. |
| 2026-12-14 | Knowledge Test mode first, Confidence Auction later | Proves the core idea first. The engine is designed so modes can be added as rulesets. |
| 2026-12-14 | Scoring uses `timeTakenMs`, not a separate late flag | One source of truth for lateness |
| 2026-12-14 | Late answers are recorded but score 0 and add no time | Keeps the tie-break fair |
| 2026-12-25 | Players will choose the number of questions (after B2.2) | More flexible games; 10 stays the default |

## 11. Glossary

- **Server:** the program that runs the game rules. **Client:** the app in the player's browser.
- **WebSocket:** a constant two-way connection used for live updates.
- **Repository (repo):** your project folder tracked by Git. **Commit:** a saved snapshot.
- **Dependency:** a library your project uses.
- **Environment variable:** a private setting (like a key) kept outside the code.
- **Unit test:** a small automatic check that one piece of logic behaves correctly.
- **Immutability:** returning new objects instead of changing existing ones.

## 12. AWS track (study project)

The game is also hands-on training for the AWS Solutions Architect Associate exam. After the thin local game works, deploy it in stages:

1. Simple deploy: S3 + CloudFront, one EC2 instance, Route 53, ACM
2. VPC, load balancer, Auto Scaling, RDS Multi-AZ
3. Redis (ElastiCache) and sticky sessions for real-time rooms
4. Security and secrets: least-privilege IAM, Secrets Manager, KMS, WAF
5. Operations: CloudWatch, SNS, CloudTrail, backups
6. Infrastructure as code with CloudFormation
7. Alternatives and trade-offs (Fargate, serverless, Cognito, SQS, Athena)

After every stage, write a 5-line decision record here: what I built, what I rejected, why, what it costs, and what breaks if one component fails.

**Cost rules:** set an AWS Budget and billing alarm first, tag everything, and delete expensive resources (NAT gateways, load balancers, Multi-AZ databases, ElastiCache) after each study session.

## 13. Current status

- Last completed: Milestone 4 (solo game in the browser)
- Working on: Milestone 5 (results screen with accuracy per topic)
- Next: Milestone 6 (rooms and multiplayer). Milestone 2 still needs more questions.
- Open questions: final game name, hosting choice
