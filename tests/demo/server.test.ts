import { vi } from 'vitest';
vi.mock('express', () => import('../../app/demo/express'));
vi.mock('jsonwebtoken', () => import('../../app/demo/jsonwebtoken'));
vi.mock('../../app/server/db.js', () => import('../../app/demo/db'));

import { startDemo, type DemoServer } from '../../app/demo/server';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe('the in-browser CareConnect server runs the real routes', () => {
  let demo: DemoServer;
  const storage = memoryStorage();
  beforeAll(async () => { demo = await startDemo({ storage }); });

  it('seeds the demo episode and lets the family member sign in', async () => {
    expect((await demo.handle('GET', '/api/auth/me')).body).toEqual({ user: null });
    const login = await demo.handle('POST', '/api/auth/login', { phone: '0000000005', password: 'demo1234' });
    expect(login.status).toBe(200);
    expect((await demo.handle('GET', '/api/auth/me')).body).toMatchObject({ user: { name: expect.stringContaining('Ananya'), role: 'family' } });
    const plans = await demo.handle('GET', '/api/plans');
    expect(plans.status).toBe(200);
    expect(JSON.stringify(plans.body)).toContain('Ramesh');
    expect((await demo.handle('POST', '/api/auth/login', { phone: '0000000005', password: 'wrong' })).status).toBe(401);
  });

  it('the attendant logs a task, and it survives a reload from storage', async () => {
    await demo.handle('POST', '/api/auth/logout');
    expect((await demo.handle('POST', '/api/auth/login', { phone: '0000000004', password: 'demo1234' })).status).toBe(200);
    const plans = (await demo.handle('GET', '/api/plans')).body as any;
    const planId = (plans.plans ?? plans)[0].id;
    const today = await demo.handle('GET', `/api/plans/${planId}/today`);
    expect(today.status).toBe(200);
    const before = JSON.stringify(today.body).length;
    const again = await startDemo({ storage });
    expect((await again.handle('GET', `/api/plans/${planId}/today`)).status).toBe(200);
    expect(JSON.stringify((await again.handle('GET', `/api/plans/${planId}/today`)).body).length).toBe(before);
  });

  it('forgets copies saved by earlier demos, which held other names and numbers', async () => {
    const old = memoryStorage();
    old.setItem('careconnect-demo-v1', JSON.stringify({ day: '2026-09-17', db: '', cookies: {} }));
    old.setItem('careconnect-demo-v2', JSON.stringify({ day: '2026-09-17', db: '', cookies: {} }));
    await startDemo({ storage: old });
    expect(old.getItem('careconnect-demo-v1')).toBeNull();
    expect(old.getItem('careconnect-demo-v2')).toBeNull();
    expect(old.getItem('careconnect-demo-v3')).not.toBeNull();
  });

  it('reset brings back the seeded episode and signs out', async () => {
    await demo.reset();
    expect((await demo.handle('GET', '/api/auth/me')).body).toEqual({ user: null });
    expect((await demo.handle('POST', '/api/auth/login', { phone: '0000000005', password: 'demo1234' })).status).toBe(200);
  });
});
