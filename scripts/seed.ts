/**
 * Seeds a realistic demo episode: a 74-year-old man recovering from a hip replacement
 * in Delhi, supervised by his daughter in Bengaluru, with one attendant replacement
 * midway through — the single most common failure mode CareConnect is built for.
 *
 * Run with: npm run seed          (add RESET=1 to wipe the database first)
 */
import fs from 'node:fs';
import path from 'node:path';
import { resetDb } from '../app/server/db.js';
import { seedDemo } from '../app/server/demoSeed.js';

const DB_FILE = process.env.DB_PATH || path.resolve(process.cwd(), 'data/careconnect.db');

if (process.env.RESET === '1' && DB_FILE !== ':memory:' && fs.existsSync(DB_FILE)) {
  resetDb();
  for (const suffix of ['', '-wal', '-shm']) {
    const f = `${DB_FILE}${suffix}`;
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
}

seedDemo();
