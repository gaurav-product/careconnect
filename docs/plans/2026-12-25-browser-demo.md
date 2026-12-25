# Plan: CareConnect live demo in the browser (GitHub Pages)

Goal: anyone can open CareConnect from a link, without a login or a server, and walk the seeded demo episode as the family member or the attendant.
Non-goals: no real accounts, no real notifications, no shared data between visitors, no change to the Express server's behaviour.
Health surface: the demo shows a fictional patient. The banner says it is fictional and gives no medical advice.

Approach: run the **same route and service code** in the browser. sql.js (SQLite compiled to WebAssembly, free, MIT) stands in for better-sqlite3, and a small router stands in for Express. The client's `api.ts` calls this in-browser server instead of `fetch` when built in demo mode. Data lives only in the visitor's browser (localStorage) and can be reset.

New dependency: `sql.js` (free; allowed by the owner for this demo). About 650 KB of WebAssembly, loaded only by the demo build.

| # | Task | Files | Test first | Done when |
|---|---|---|---|---|
| 1 | Move the schema into its own module | `app/server/schema.ts`, `app/server/db.ts` | existing server tests | `npm test` 70/70 |
| 2 | Move the demo seed into a reusable function | `app/server/demoSeed.ts`, `scripts/seed.ts` | existing tests; `npm run seed` on a temp DB | same output as before |
| 3 | better-sqlite3-style adapter over sql.js | `app/demo/sqlite.ts` | `tests/demo/sqlite.test.ts` | get/all/run/exec/transaction pass |
| 4 | Express-style router for the browser | `app/demo/express.ts` | `tests/demo/router.test.ts` | params, query, middleware, errors pass |
| 5 | In-browser server: real routers, cookie jar, seed, reset, save | `app/demo/server.ts`, `app/demo/db.ts`, `app/demo/jsonwebtoken.ts` | `tests/demo/server.test.ts`: demo login, plan, log a task | passes in Node |
| 6 | Demo build: base path, module swaps, router basename, 404 fallback, banner with Reset | `vite.config.ts`, `app/client/lib/api.ts`, `app/client/main.tsx`, `app/client/components/DemoBanner.tsx` | Playwright on the built demo | sign in as family and as attendant, no console errors |
| 7 | Pages workflow (runs only after the owner turns Pages on) | `.github/workflows/pages.yml` | — | build job green in CI |

Approval needed from the owner: turning on GitHub Pages for this repository, merging.
