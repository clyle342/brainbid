import { openDatabase } from './db/database';
import { createApp } from '../http/app';
import { createSoloService } from './solo/soloService';

const PORT = 3000;
const MINUTE_MS = 60_000;

const db = openDatabase('brainbid.db');
const service = createSoloService({ db });

// Once a minute, forget games nobody has touched for 30 minutes.
setInterval(() => service.removeIdleSessions(30 * MINUTE_MS), MINUTE_MS);

createApp({ db, service }).listen(PORT, (error) => {
  if (error) throw error; // for example: the port is already in use
  console.log(`brainbid server is running at http://localhost:${PORT}`);
});