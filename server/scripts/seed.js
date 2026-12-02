import { initDb, runMigrations, runSeed, closeDb } from '../config/db.js';

async function main() {
  const pool = await initDb({ seedIfEmpty: false });
  await runMigrations(pool);
  await runSeed(pool);
  console.log('Database seeded successfully.');
  await closeDb();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
