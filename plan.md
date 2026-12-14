 A player journey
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


One question round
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
Score each player (correct = 100, wrong or none = 0, late = rejected)
   |
   v
Send reveal: correct option, points, current ranking (5 seconds)
   |
   v
More questions? -- yes --> back to the top
   | no
   v
Send final results

Browser (React app)  <-- live messages (WebSocket) + requests -->  Server (Node.js)
                                                                     - rooms and timers
                                                                     - scoring
                                                                     - picks questions
                                                                          |
                                                                          v
                                                                  SQLite (questions)