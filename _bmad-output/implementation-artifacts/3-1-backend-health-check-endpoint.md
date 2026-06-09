---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 3.1: Backend Health Check Endpoint

Status: done

## Story

As a **developer/operator**,
I want the backend to expose a `/health` endpoint,
so that Docker and other tooling can verify the service is alive and ready to serve traffic.

## Acceptance Criteria

1. **Given** the server is running, **When** `GET /health` is called, **Then** it returns `200 { "status": "ok", "db": "ok" }` confirming server and DB connectivity; no authentication required.

2. **Given** the SQLite database file is missing or unreadable, **When** `GET /health` is called, **Then** it returns `503 { "status": "error", "db": "error" }` — always a deliberate status, never a raw 500.

3. **Given** any error occurs inside the health handler, **When** `GET /health` is called, **Then** the endpoint still returns valid JSON; the error is logged server-side; the task error middleware does NOT intercept it — response shape is health-specific (`{ status, db }`), not `{ error: { code, message } }`.

## Tasks / Subtasks

- [x] Task 1: Create `server/src/routes/health.ts` (AC: 1, 2, 3)
  - [x] Export `healthRouter = Router()`
  - [x] `GET /` handler — try/catch wraps `getDb().prepare('SELECT 1').get()`
  - [x] On success: `res.json({ status: 'ok', db: 'ok' })`
  - [x] On catch: `console.error(...)` then `res.status(503).json({ status: 'error', db: 'error' })`
  - [x] Never call `next(err)` — all paths return health-specific JSON directly

- [x] Task 2: Mount `healthRouter` in `server/src/app.ts` (AC: 1, 3)
  - [x] Import `healthRouter` from `./routes/health`
  - [x] `app.use('/health', healthRouter)` — add BEFORE `app.use('/api/tasks', tasksRouter)`
  - [x] No other changes to `app.ts`

- [x] Task 3: Create `server/src/routes/health.routes.test.ts` (AC: 1, 2, 3)
  - [x] Happy path: `GET /health` → `200`, `Content-Type: application/json`, body `{ status: 'ok', db: 'ok' }`
  - [x] DB error: spy on `getDb` to throw → `503 { status: 'error', db: 'error' }`
  - [x] Response shape is health-specific — does NOT match `{ error: { code, message } }` task envelope

## Dev Notes

### Critical: Endpoint Lives at `/health`, Not `/api/health`

The architecture specifies this endpoint is for Docker HEALTHCHECK usage. It sits outside the `/api` namespace. Mount it at `/health` in `app.ts`.

### Critical: Health Handler Must NEVER Call `next(err)`

The task error middleware (`errorHandler.ts`) formats errors as `{ error: { code, message } }`. The health endpoint must never emit that shape. All errors are caught internally — the handler always returns `{ status, db }` JSON directly without calling `next`.

```typescript
// server/src/routes/health.ts
import { Router } from 'express';
import { getDb } from '../db/connection';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  try {
    getDb().prepare('SELECT 1').get();
    res.json({ status: 'ok', db: 'ok' });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(503).json({ status: 'error', db: 'error' });
  }
});
```

### Critical: `app.ts` Mount Order

```typescript
// server/src/app.ts — updated
import express from 'express';
import { healthRouter } from './routes/health';
import { tasksRouter } from './routes/tasks';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(express.json({ limit: '100kb' }));
app.use('/health', healthRouter);       // ← ADD before /api/tasks
app.use('/api/tasks', tasksRouter);
app.use(errorHandler);
```

### Critical: How to Test the DB-Down Case

`getDb()` in `connection.ts` is a singleton returning `_db`. Use `vi.spyOn` on the imported module to simulate a DB failure. Restore after the test.

```typescript
// server/src/routes/health.routes.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { closeDb } from '../db/connection';
import { runMigrations } from '../db/migrate';
import * as connection from '../db/connection';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => {
  closeDb();
  vi.restoreAllMocks();
});

describe('GET /health', () => {
  it('200 { status: ok, db: ok } when DB is healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('503 { status: error, db: error } when DB throws', async () => {
    vi.spyOn(connection, 'getDb').mockImplementationOnce(() => {
      throw new Error('DB unavailable');
    });
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: 'error' });
  });

  it('response body never matches the task error envelope shape', async () => {
    const res = await request(app).get('/health');
    expect(res.body).not.toHaveProperty('error');
  });
});
```

**Why `vi.spyOn(connection, 'getDb')` not `vi.mock`?** `vi.spyOn` is per-test and restores cleanly via `vi.restoreAllMocks()`. The singleton `_db` in `connection.ts` will be reset by `closeDb()` in `afterEach`. Mocking `getDb` to throw simulates a database that can't be opened — the same failure path as a missing/unreadable DB file.

### DB Probe Query

`getDb().prepare('SELECT 1').get()` is the minimal DB liveness check. It verifies:
- `getDb()` can return the database instance without throwing
- The DB can execute a trivial query

This does NOT check the `tasks` table specifically — just that the SQLite connection is alive.

### 503 vs 500

The epics spec is explicit: the error path returns `503`, not `500`. `503 Service Unavailable` signals "I'm alive but can't serve" — semantically correct for a health check that detects DB unavailability. A raw `500` would indicate an unhandled crash; `503` is deliberate.

### No `console.error` in Production-like Test Runs

The error log line `console.error('Health check failed:', err)` will print to test output when the DB-down test runs. This is expected and harmless. No need to suppress or spy on it in tests.

### Project Structure Notes

- `server/src/routes/health.ts` — NEW file, same directory as `tasks.ts`
- `server/src/routes/health.routes.test.ts` — NEW test file, matches the `tasks.routes.test.ts` naming convention
- `server/src/app.ts` — UPDATE only: add one import and one `app.use()` line

### Existing Patterns to Follow

- **Router export style:** `export const healthRouter = Router()` — matches `export const tasksRouter = Router()` in `tasks.ts`
- **Test file structure:** `beforeEach(() => { closeDb(); runMigrations(); })` + `afterEach(() => { closeDb(); })` — exact same setup/teardown as `tasks.routes.test.ts`
- **`supertest` import:** `import request from 'supertest'` (no type-only import needed)
- **`vi.spyOn` for mocking:** matches the `vi.spyOn(taskRepo, 'findAll')` pattern in `tasks.routes.test.ts`

### What NOT to Do

- **Do NOT add the health route to `tasksRouter`** — it's a separate concern, not an `/api/tasks` sub-route
- **Do NOT add authentication** — health check is explicitly unauthenticated (Docker needs to call it without credentials)
- **Do NOT modify the existing error middleware** — it should continue to work unchanged for task routes
- **Do NOT write a separate `health` function in `taskRepo.ts`** — the health check queries the DB directly via `getDb()`
- **Do NOT add a `healthSchema` to the shared package** — this is a server-internal response, not a shared contract

### References

- Epics: Story 3.1 AC and test scenarios — [epics.md#Story 3.1]
- Architecture: REST API structure, Express app layout — [architecture.md#API & Communication Patterns]
- Architecture: File structure — `server/src/routes/` — [architecture.md#Complete Project Directory Structure]
- Architecture: Error envelope `{ error: { code, message } }` must NOT appear in health response — [architecture.md#Format Patterns]
- Architecture: AR13 baseline hardening (health endpoint is unauthenticated by design) — [architecture.md#Authentication & Security]
- Previous story: `vi.spyOn` mocking pattern used in `tasks.routes.test.ts` — [tasks.routes.test.ts#GET /api/tasks]
- Previous story: `closeDb()` + `runMigrations()` test lifecycle — [2-3-delete-task-with-confirmation.md#Testing: Server Extension Pattern]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Created `server/src/routes/health.ts`: `healthRouter` with single `GET /` handler; try/catch around `getDb().prepare('SELECT 1').get()`; success → `200 { status:'ok', db:'ok' }`; catch → `console.error` + `503 { status:'error', db:'error' }`; never calls `next(err)`.
- Updated `server/src/app.ts`: added `healthRouter` import and `app.use('/health', healthRouter)` before `/api/tasks` mount; no other changes.
- Created `server/src/routes/health.routes.test.ts`: 3 tests covering AC1 (200 happy path), AC2 (503 DB-down via `vi.spyOn`), AC3 (no task error envelope in response). All 43 server tests pass; zero regressions.

### File List

- server/src/routes/health.ts (new)
- server/src/routes/health.routes.test.ts (new)
- server/src/app.ts (modified)

### Review Findings

- [x] [Review][Patch] Envelope-shape test only asserts on happy path — also assert `not.toHaveProperty('error')` in the 503 DB-throws test [health.routes.test.ts:27-30]
- [x] [Review][Patch] No `Content-Type: application/json` assertion on 503 response [health.routes.test.ts:27-30]
- [x] [Review][Defer] `SELECT 1` probe doesn't detect open-but-corrupt DB or WAL issues [health.ts:7] — deferred, pre-existing/by-design per spec
- [x] [Review][Defer] `console.error` logs raw `err` including stack traces / potential DB file paths [health.ts:10] — deferred, spec-defined behavior
- [x] [Review][Defer] `getDb()` lazy re-opens a closed DB, masking a "service was stopped" signal [health.ts:7] — deferred, architectural consequence of singleton pattern
- [x] [Review][Defer] `runMigrations()` idempotency in test `beforeEach` — pre-existing test infrastructure concern [health.routes.test.ts:8-10] — deferred, pre-existing

## Change Log

- 2026-06-09: Implemented Story 3.1 — `/health` endpoint with DB liveness probe; 3 route tests added; all ACs satisfied.
