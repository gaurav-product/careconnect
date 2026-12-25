import { createDemoApp, Router } from '../../app/demo/express';

class Boom extends Error { status = 418; code = 'teapot'; }

describe('Express-style router for the browser', () => {
  const app = createDemoApp({
    onError: (err, res) => res.status((err as Boom).status ?? 500).json({ error: (err as Boom).code ?? 'server_error' })
  });
  const a = Router();
  a.get('/templates', (_req, res) => res.json({ which: 'templates' }));
  a.get('/:id', (req, res) => res.json({ id: req.params.id, q: req.query.q }));
  const gated = Router();
  gated.use((req, _res, next) => (req.headers.ok ? next() : next(new Boom())));
  gated.post('/things/:thingId/done', (req, res) => res.status(201).json({ thing: req.params.thingId, body: req.body }));
  gated.get('/sync-throw', () => { throw new Boom(); });
  app.use('/api/a', a);
  app.use('/api', gated);

  it('matches routes in order, with params and query', async () => {
    expect(await app.handle({ method: 'GET', url: '/api/a/templates' })).toMatchObject({ status: 200, body: { which: 'templates' } });
    expect(await app.handle({ method: 'GET', url: '/api/a/p1?q=x%20y' })).toMatchObject({ status: 200, body: { id: 'p1', q: 'x y' } });
  });
  it('runs router middleware, passes errors to the error handler and falls through to 404', async () => {
    expect(await app.handle({ method: 'POST', url: '/api/things/t9/done', body: { a: 1 }, headers: { ok: '1' } }))
      .toMatchObject({ status: 201, body: { thing: 't9', body: { a: 1 } } });
    expect(await app.handle({ method: 'POST', url: '/api/things/t9/done' })).toMatchObject({ status: 418, body: { error: 'teapot' } });
    expect(await app.handle({ method: 'GET', url: '/api/sync-throw', headers: { ok: '1' } })).toMatchObject({ status: 418 });
    expect(await app.handle({ method: 'GET', url: '/api/a/p1/deeper', headers: { ok: '1' } })).toMatchObject({ status: 404 });
  });
  it('keeps cookies set by a handler for later requests', async () => {
    const r = Router();
    r.post('/in', (_req, res) => { res.cookie('s', 'tok', {}); res.status(204).end(); });
    r.get('/who', (req, res) => res.json({ s: req.cookies.s ?? null }));
    r.post('/out', (_req, res) => { res.clearCookie('s'); res.json({ ok: true }); });
    const app2 = createDemoApp({ onError: (_e, res) => res.status(500).json({}) });
    app2.use('/api', r);
    expect((await app2.handle({ method: 'POST', url: '/api/in' })).status).toBe(204);
    expect((await app2.handle({ method: 'GET', url: '/api/who' })).body).toEqual({ s: 'tok' });
    await app2.handle({ method: 'POST', url: '/api/out' });
    expect((await app2.handle({ method: 'GET', url: '/api/who' })).body).toEqual({ s: null });
  });
});
