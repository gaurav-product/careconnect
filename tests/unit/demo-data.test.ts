/** The demo is public: every person, place and number in it must be clearly invented. */
import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEMO_PHONES } from '../../app/shared/demo';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'careconnect-demo-'));
process.env.DB_PATH = path.join(dir, 'demo.db');
const { getDb } = await import('../../app/server/db.js');
const { seedDemo } = await import('../../app/server/demoSeed.js');

const OLD = /Max S(uper|aket)|Saket|Sahyog|Menon/;
/** the sample doctor's earlier name; a line may break in the middle of it */
const OLD_DOCTOR = /Dr\.\s+Demo\b/;
const REAL_NUMBER = /(?<!\d)[6-9]\d{9}(?!\d)/;

/** Every value in every table, as text. */
function seeded(): string[] {
  seedDemo(() => {});
  const db = getDb();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
  return tables.flatMap(({ name }) =>
    (db.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[]).flatMap((row) => Object.values(row).map(String))
  );
}

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('demo data', () => {
  const values = seeded();

  it('holds no number that a real person could own', () => {
    expect(values.length).toBeGreaterThan(500);
    expect(values.filter((v) => REAL_NUMBER.test(v))).toEqual([]);
    const numbers = [...new Set(values.filter((v) => /^\d{10}$/.test(v)))].sort();
    expect(numbers).toEqual([...DEMO_PHONES]);
  });

  it('names the sample hospital, agency and doctor, and none of the earlier ones that looked real', () => {
    expect(values.filter((v) => OLD.test(v))).toEqual([]);
    expect(values).toEqual(expect.arrayContaining(['Sample City Hospital', 'Sample Home Care', 'Dr. Sample (Orthopaedics)', 'Ramesh Iyer', 'Ananya Iyer', 'Sunita Devi', 'Reena Kumari']));
  });

  it('is the only place they could come back: the app and the README are clean too', () => {
    const files = execFileSync('git', ['ls-files', 'app', 'README.md', 'scripts', 'docs'], { encoding: 'utf8' })
      .split('\n').filter((f) => /\.(tsx?|md|html)$/.test(f) && fs.existsSync(f));
    expect(files.filter((f) => { const text = fs.readFileSync(f, 'utf8'); return OLD.test(text) || OLD_DOCTOR.test(text) || REAL_NUMBER.test(text); })).toEqual([]);
  });
});
