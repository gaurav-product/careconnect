/**
 * CareConnect's API, running inside the visitor's browser for the live demo.
 * It mounts the real Express routers from app/server on the small Express stand-in, over SQLite
 * compiled to WebAssembly (sql.js). The data is a fictional, seeded episode. It is saved only in
 * this browser (localStorage) and can be reset at any time. Nothing is sent to a server.
 */
import initSqlJs from 'sql.js';
import { z } from 'zod';
import { createDemoApp, type Res } from './express';
import { wrap, type DemoDatabase } from './sqlite';
import { setDb } from './db';
import { SCHEMA } from '../server/schema';
import { seedDemo } from '../server/demoSeed';
import { HttpError } from '../server/errors';
import { authRouter } from '../server/routes/auth';
import { planRouter } from '../server/routes/plans';
import { careRouter } from '../server/routes/care';
import { familyRouter } from '../server/routes/family';
import { resetRateLimits } from '../server/rateLimit';
import { istDate } from '../server/util';

const KEY = 'careconnect-demo-v3';
/** Saved copies of earlier demos, with other names and numbers: removed on the next visit. */
const OLD_KEYS = ['careconnect-demo-v1', 'careconnect-demo-v2'];
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
interface Saved { day: string; db: string; cookies: Record<string, string> }

const toB64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export interface DemoServer {
  handle(method: string, url: string, body?: unknown): Promise<{ status: number; body: unknown }>;
  reset(): Promise<void>;
}

export async function startDemo(opts: { storage?: Store; locateWasm?: (file: string) => string } = {}): Promise<DemoServer> {
  const SQL = await initSqlJs(opts.locateWasm ? { locateFile: opts.locateWasm } : undefined);
  const storage = opts.storage;
  let db: DemoDatabase;

  const app = createDemoApp({
    onError(err: unknown, res: Res) {
      if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
        return;
      }
      console.error('[careconnect demo] unhandled error', err);
      res.status(500).json({ error: 'server_error', message: 'Something went wrong in the demo. Try Reset demo.' });
    }
  });
  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'careconnect-demo' }));
  app.use('/api/auth', authRouter as never);
  app.use('/api/plans', planRouter as never);
  app.use('/api', careRouter as never);
  app.use('/api', familyRouter as never);
  // The real server stores client analytics; the demo keeps nothing about the visitor.
  app.post('/api/events', (req, res) => {
    const ok = z.object({ name: z.string().min(2).max(60) }).passthrough().safeParse(req.body).success;
    res.status(ok ? 202 : 400).json(ok ? { ok: true } : { error: 'bad_request', message: 'Bad event payload.' });
  });

  function seedFresh() {
    db = wrap(new SQL.Database());
    db.exec(SCHEMA);
    setDb(db);
    seedDemo(() => {});
    for (const k of Object.keys(app.cookies)) delete app.cookies[k];
    resetRateLimits();
    save();
  }

  function save() {
    if (!storage) return;
    const saved: Saved = { day: istDate(new Date()), db: toB64(db.save()), cookies: { ...app.cookies } };
    try { storage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage full or blocked: keep working in memory */ }
  }

  function load(): boolean {
    const raw = storage?.getItem(KEY);
    if (!raw) return false;
    try {
      const saved = JSON.parse(raw) as Saved;
      // The seeded episode is dated relative to today, so start it again on a new day.
      if (saved.day !== istDate(new Date())) return false;
      db = wrap(new SQL.Database(fromB64(saved.db)));
      db.exec('PRAGMA foreign_keys = ON');
      setDb(db);
      Object.assign(app.cookies, saved.cookies);
      return true;
    } catch {
      return false;
    }
  }

  OLD_KEYS.forEach((k) => storage?.removeItem(k));
  if (!load()) seedFresh();

  return {
    async handle(method, url, body) {
      const out = await app.handle({ method, url, body });
      if (method.toUpperCase() !== 'GET') save();
      return out;
    },
    async reset() {
      db.close();
      storage?.removeItem(KEY);
      seedFresh();
    }
  };
}
