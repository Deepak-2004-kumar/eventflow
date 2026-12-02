import { initDb, runMigrations, closeDb } from '../config/db.js';

async function main() {
  const pool = await initDb({ seedIfEmpty: false });
  await runMigrations(pool);
  console.log('Database migrations applied successfully.');
  await closeDb();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
