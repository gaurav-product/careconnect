/** Browser demo replacement for app/server/db.ts: the same getDb()/resetDb(), backed by sql.js. */
import type { DemoDatabase } from './sqlite';

let current: DemoDatabase | null = null;

export function setDb(db: DemoDatabase | null): void {
  current = db;
}

export function getDb(): DemoDatabase {
  if (!current) throw new Error('The demo database is not ready yet.');
  return current;
}

export function resetDb(): void {
  current = null;
}
