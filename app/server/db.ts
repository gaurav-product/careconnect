import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA } from './schema.js';

let db: Database.Database | null = null;



export function getDb(): Database.Database {
  if (db) return db;
  const file = process.env.DB_PATH || path.resolve(process.cwd(), 'data/careconnect.db');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new Database(file);
  db.exec(SCHEMA);
  return db;
}

/** Test helper: drop the cached handle so the next getDb() re-opens (used with DB_PATH=:memory:). */
export function resetDb(): void {
  if (db) db.close();
  db = null;
}
