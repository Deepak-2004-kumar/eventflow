import pg from 'pg';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { PGlite } from '@electric-sql/pglite';
import { env } from './env.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '../../database/migrations');
const SEED_PATH = path.resolve(__dirname, '../../database/seed.sql');
const PGLITE_DATA_DIR = path.resolve(__dirname, '../.pglite-data');

let poolInstance = null;
let pgliteInstance = null;
let pgliteTxLock = Promise.resolve();
let initPromise = null;

function createPglitePool(pglite) {
  const runExclusive = async (fn) => {
    let release;
    const prev = pgliteTxLock;
    pgliteTxLock = new Promise((res) => {
      release = res;
    });
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  };

  return {
    isEmbedded: true,
    async query(text, params = []) {
      return runExclusive(() => pglite.query(text, params));
    },
    async exec(sql) {
      return runExclusive(() => pglite.exec(sql));
    },
    async connect() {
      let releaseLock;
      const prev = pgliteTxLock;
      pgliteTxLock = new Promise((res) => {
        releaseLock = res;
      });
      await prev;

      let released = false;
      return {
        async query(text, params = []) {
          if (released) throw new Error('Client already released');
          return pglite.query(text, params);
        },
        release() {
          if (!released) {
            released = true;
            releaseLock();
          }
        },
      };
    },
    async end() {
      await pglite.close();
    },
  };
}

export async function runMigrations(dbPool) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    if (dbPool.isEmbedded) {
      await dbPool.exec(sql);
    } else {
      await dbPool.query(sql);
    }
  }
}

export async function runSeed(dbPool) {
  const sql = await fs.readFile(SEED_PATH, 'utf8');
  if (dbPool.isEmbedded) {
    await dbPool.exec(sql);
  } else {
    await dbPool.query(sql);
  }
}

export async function initDb({ seedIfEmpty = true } = {}) {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (env.databaseUrl) {
      poolInstance = new Pool({
        connectionString: env.databaseUrl,
        ssl: env.pgSsl ? { rejectUnauthorized: false } : false,
        max: 20,
        idleTimeoutMillis: 30000,
      });
      poolInstance.isEmbedded = false;
      return poolInstance;
    }

    const storageTarget = env.nodeEnv === 'test' ? undefined : PGLITE_DATA_DIR;
    pgliteInstance = new PGlite(storageTarget);
    await pgliteInstance.waitReady;
    poolInstance = createPglitePool(pgliteInstance);

    await runMigrations(poolInstance);
    if (seedIfEmpty) {
      const { rows } = await poolInstance.query('SELECT COUNT(*)::int AS cnt FROM profiles');
      if (rows[0].cnt === 0) {
        await runSeed(poolInstance);
      }
    }
    return poolInstance;
  })();

  return initPromise;
}

export async function getPool() {
  if (!poolInstance) {
    await initDb();
  }
  return poolInstance;
}

export async function query(text, params = []) {
  const pool = await getPool();
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback errors after connection/tx failure
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function resetEmbeddedDbForTests() {
  if (!poolInstance || !poolInstance.isEmbedded) return;
  await poolInstance.exec(`
    TRUNCATE TABLE
      newsletter_subscribers,
      password_reset_tokens,
      refresh_tokens,
      audit_logs,
      organizer_applications,
      reviews,
      notifications,
      favorites,
      check_ins,
      tickets,
      booking_items,
      bookings,
      ticket_types,
      events,
      categories,
      profiles
    RESTART IDENTITY CASCADE;
  `);
  await runSeed(poolInstance);
}

export async function closeDb() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
    pgliteInstance = null;
    initPromise = null;
  }
}
