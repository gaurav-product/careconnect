import initSqlJs from 'sql.js';
import { wrap } from '../../app/demo/sqlite';

async function fresh() {
  const SQL = await initSqlJs();
  const db = wrap(new SQL.Database());
  db.exec('PRAGMA foreign_keys = ON; CREATE TABLE t (id TEXT PRIMARY KEY, n INTEGER, note TEXT); CREATE TABLE c (id TEXT, t_id TEXT REFERENCES t(id))');
  return db;
}

describe('better-sqlite3-style adapter over sql.js', () => {
  it('run, get and all behave like better-sqlite3', async () => {
    const db = await fresh();
    const info = db.prepare('INSERT INTO t (id, n, note) VALUES (?, ?, ?)').run('a', 1, undefined);
    expect(info.changes).toBe(1);
    db.prepare('INSERT INTO t (id, n) VALUES (?, ?)').run('b', 2);
    expect(db.prepare('SELECT * FROM t WHERE id = ?').get('a')).toEqual({ id: 'a', n: 1, note: null });
    expect(db.prepare('SELECT * FROM t WHERE id = ?').get('zz')).toBeUndefined();
    expect(db.prepare('SELECT id FROM t ORDER BY n').all()).toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(db.prepare('UPDATE t SET n = 5 WHERE id = ?').run('none').changes).toBe(0);
  });

  it('a transaction rolls back when its function throws', async () => {
    const db = await fresh();
    const tx = db.transaction(() => {
      db.prepare('INSERT INTO t (id, n) VALUES (?, ?)').run('x', 1);
      throw new Error('stop');
    });
    expect(() => tx()).toThrow('stop');
    expect(db.prepare('SELECT COUNT(*) AS n FROM t').get()).toEqual({ n: 0 });
    db.transaction(() => db.prepare('INSERT INTO t (id, n) VALUES (?, ?)').run('y', 1))();
    expect(db.prepare('SELECT COUNT(*) AS n FROM t').get()).toEqual({ n: 1 });
  });

  it('enforces constraints, and keeps foreign keys on after a save', async () => {
    const db = await fresh();
    db.prepare('INSERT INTO t (id) VALUES (?)').run('a');
    expect(() => db.prepare('INSERT INTO t (id) VALUES (?)').run('a')).toThrow(/UNIQUE/);
    const bytes = db.save();
    expect(bytes.length).toBeGreaterThan(0);
    expect(() => db.prepare('INSERT INTO c (id, t_id) VALUES (?, ?)').run('c1', 'missing')).toThrow(/FOREIGN KEY/);
  });
});
