/**
 * A minimal stand-in for Express, used only by the browser demo build (vite.config.ts aliases
 * 'express' to this file). It supports what CareConnect's routers use: Router() with get, post,
 * patch, put, delete and use; path params; query strings; route and router middleware; next(err);
 * res.status/json/end/setHeader/cookie/clearCookie. Matching follows Express: first match wins,
 * and a router with no matching route passes the request on to the next one.
 */
export interface Req {
  method: string; path: string; url: string;
  params: Record<string, string>; query: Record<string, string>;
  body: any; cookies: Record<string, string>; headers: Record<string, string>; ip: string;
  [extra: string]: any;
}
export interface Res {
  statusCode: number; body: unknown; ended: boolean;
  status(code: number): Res; json(body: unknown): Res; end(): Res; send(body?: unknown): Res;
  setHeader(name: string, value: string): Res;
  cookie(name: string, value: string, opts?: unknown): Res; clearCookie(name: string, opts?: unknown): Res;
}
export type Next = (err?: unknown) => void;
export type Handler = (req: Req, res: Res, next: Next) => unknown;
export type Request = Req; export type Response = Res; export type NextFunction = Next;

interface Layer { method: string | null; prefix: boolean; keys: string[]; re: RegExp; handlers: (Handler | RouterInstance)[] }

function compile(path: string, prefix: boolean) {
  const keys: string[] = [];
  const pattern = path.replace(/\/$/, '').replace(/[.+*?^${}()|[\]\\]/g, '\\$&').replace(/:(\w+)/g, (_m, k) => { keys.push(k); return '([^/]+)'; });
  return { keys, re: new RegExp(`^${pattern}${prefix ? '(?=/|$)' : '/?$'}`) };
}

export interface RouterInstance {
  isRouter: true; layers: Layer[];
  get(path: string, ...h: Handler[]): RouterInstance; post(path: string, ...h: Handler[]): RouterInstance;
  patch(path: string, ...h: Handler[]): RouterInstance; put(path: string, ...h: Handler[]): RouterInstance;
  delete(path: string, ...h: Handler[]): RouterInstance;
  use(pathOrHandler: string | Handler | RouterInstance, ...h: (Handler | RouterInstance)[]): RouterInstance;
}

export function Router(): RouterInstance {
  const r: RouterInstance = {
    isRouter: true, layers: [],
    get: (p, ...h) => add('GET', p, h), post: (p, ...h) => add('POST', p, h), patch: (p, ...h) => add('PATCH', p, h),
    put: (p, ...h) => add('PUT', p, h), delete: (p, ...h) => add('DELETE', p, h),
    use(first, ...rest) {
      const path = typeof first === 'string' ? first : '/';
      const handlers = typeof first === 'string' ? rest : [first, ...rest];
      r.layers.push({ method: null, prefix: true, ...compile(path, true), handlers });
      return r;
    }
  };
  function add(method: string, path: string, handlers: Handler[]) {
    r.layers.push({ method, prefix: false, ...compile(path, false), handlers });
    return r;
  }
  return r;
}

/** Runs the request through a router; res.ended tells the caller whether it was handled. */
async function dispatch(router: RouterInstance, req: Req, res: Res, path: string): Promise<void> {
  for (const layer of router.layers) {
    if (layer.method && layer.method !== req.method) continue;
    const m = layer.re.exec(path);
    if (!m) continue;
    const params = { ...req.params };
    layer.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    req.params = params;
    const rest = layer.prefix ? path.slice(m[0].length) || '/' : path;
    for (const h of layer.handlers) {
      if ((h as RouterInstance).isRouter) {
        await dispatch(h as RouterInstance, req, res, rest);
      } else {
        let passed = false;
        let failure: unknown;
        await (h as Handler)(req, res, (err?: unknown) => { passed = true; failure = err; });
        if (failure) throw failure;
        // A handler that neither responds nor calls next() stops the chain, as in Express.
        if (!passed) { res.ended = true; return; }
      }
      if (res.ended) return;
    }
    if (res.ended) return;
  }
}

export interface DemoRequest { method: string; url: string; body?: unknown; headers?: Record<string, string> }
export interface DemoResponse { status: number; body: unknown }

export function createDemoApp(opts: { onError: (err: unknown, res: Res) => void }) {
  const root = Router();
  const cookies: Record<string, string> = {};
  return {
    use: root.use.bind(root) as RouterInstance['use'],
    get: root.get.bind(root) as RouterInstance['get'],
    post: root.post.bind(root) as RouterInstance['post'],
    cookies,
    async handle({ method, url, body, headers = {} }: DemoRequest): Promise<DemoResponse> {
      const u = new URL(url, 'http://demo.local');
      const req: Req = {
        method: method.toUpperCase(), path: u.pathname, url, params: {},
        query: Object.fromEntries(u.searchParams), body: body ?? {}, cookies: { ...cookies }, headers, ip: 'browser-demo'
      };
      const res: Res = {
        statusCode: 200, body: undefined, ended: false,
        status(code) { res.statusCode = code; return res; },
        json(b) { res.body = b; res.ended = true; return res; },
        send(b) { res.body = b; res.ended = true; return res; },
        end() { res.ended = true; return res; },
        setHeader() { return res; },
        cookie(name, value) { cookies[name] = value; return res; },
        clearCookie(name) { delete cookies[name]; return res; }
      };
      try {
        await dispatch(root, req, res, u.pathname);
        if (!res.ended) res.status(404).json({ error: 'not_found', message: 'That endpoint does not exist.' });
      } catch (err) {
        opts.onError(err, res);
      }
      return { status: res.statusCode, body: res.body };
    }
  };
}

const express = Object.assign(() => { throw new Error('Use createDemoApp() in the browser demo.'); }, { Router, json: () => (_r: Req, _s: Res, n: Next) => n() });
export default express;
