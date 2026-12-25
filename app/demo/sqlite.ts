/**
 * A small better-sqlite3-style wrapper over sql.js (SQLite compiled to WebAssembly), so the
 * server's route code runs unchanged in the browser demo. It covers only what the routes use:
 * prepare().get/all/run, exec, transaction and close. Like better-sqlite3, it is synchronous.
 */
import type { Database as SqlJsDatabase, SqlValue } from 'sql.js';

type Param = SqlValue | undefined | boolean;
const norm = (params: Param[]): SqlValue[] => {
  const flat = params.length === 1 && Array.isArray(params[0]) ? (params[0] as Param[]) : params;
  return flat.map((p) => (p === undefined ? null : typeof p === 'boolean' ? (p ? 1 : 0) : p));
};

export interface RunResult { changes: number; lastInsertRowid: number }

export interface Statement {
  get(...params: Param[]): Record<string, SqlValue> | undefined;
  all(...params: Param[]): Record<string, SqlValue>[];
  run(...params: Param[]): RunResult;
}

export interface DemoDatabase {
  prepare(sql: string): Statement;
  exec(sql: string): void;
  transaction<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R;
  close(): void;
  /** The whole database as bytes, for saving in the visitor's browser. */
  save(): Uint8Array;
}

export function wrap(db: SqlJsDatabase): DemoDatabase {
  const withStatement = <T>(sql: string, fn: (s: ReturnType<SqlJsDatabase['prepare']>) => T): T => {
    const s = db.prepare(sql);
    try { return fn(s); } finally { s.free(); }
  };
  return {
    prepare(sql) {
      return {
        get: (...p) => withStatement(sql, (s) => { s.bind(norm(p)); return s.step() ? s.getAsObject() : undefined; }),
        all: (...p) => withStatement(sql, (s) => {
          s.bind(norm(p));
          const rows: Record<string, SqlValue>[] = [];
          while (s.step()) rows.push(s.getAsObject());
          return rows;
        }),
        run: (...p) => {
          withStatement(sql, (s) => s.run(norm(p)));
          const id = db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0]?.[0];
          return { changes: db.getRowsModified(), lastInsertRowid: Number(id ?? 0) };
        }
      };
    },
    exec: (sql) => void db.exec(sql),
    transaction: (fn) => (...args) => {
      db.exec('BEGIN');
      try {
        const result = fn(...args);
        db.exec('COMMIT');
        return result;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    close: () => db.close(),
    save() {
      const bytes = db.export();
      db.exec('PRAGMA foreign_keys = ON'); // export() reopens the database and resets pragmas
      return bytes;
    }
  };
}
