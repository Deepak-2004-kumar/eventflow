import app from './app.js';
import { env } from './config/env.js';
import { initDb } from './config/db.js';

async function start() {
  try {
    const db = await initDb();
    console.log(
      `[EventFlow DB] Connected (${db.isEmbedded ? 'Embedded PGlite PostgreSQL' : 'External PostgreSQL'})`
    );

    app.listen(env.port, () => {
      console.log(`[EventFlow API] Listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[EventFlow] Failed to start server:', err);
    process.exit(1);
  }
}

start();
