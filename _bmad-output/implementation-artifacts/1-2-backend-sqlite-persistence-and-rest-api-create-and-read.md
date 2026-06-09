---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 1.2: Backend — SQLite Persistence & REST API (Create + Read)

Status: done

## Story

As a **user**,
I want my tasks saved to a backend database and retrieved when I open the app,
so that my task list persists across page refreshes and browser sessions.

## Acceptance Criteria

1. **Given** the server starts, **When** the migration runner executes, **Then** `0001_create_tasks.sql` creates the `tasks` table (`id` TEXT PK, `description` TEXT NOT NULL, `completed` INTEGER 0/1, `created_at` TEXT ISO-8601) without errors; subsequent starts are idempotent.
2. **Given** a valid `POST /api/tasks` request with `{ "description": "Email the accountant" }`, **When** the handler processes it, **Then** it returns `201` with `{ "id": "<uuid-v4>", "description": "Email the accountant", "completed": false, "createdAt": "<ISO-8601>" }` — camelCase, boolean `false`, UUID string.
3. **Given** a `POST /api/tasks` request with an empty or whitespace-only description, **When** the handler processes it, **Then** it returns `400 { "error": { "code": "VALIDATION_ERROR", "message": "..." } }`.
4. **Given** a `POST /api/tasks` request with a description longer than 500 characters, **When** the handler processes it, **Then** it returns `400 { "error": { "code": "VALIDATION_ERROR", "message": "..." } }`.
5. **Given** tasks exist in the database, **When** `GET /api/tasks` is called, **Then** it returns `200` with all tasks, ordered active-first then completed, newest-first within each group; all fields camelCase with boolean `completed` (never 0/1).
6. **Given** the server throws an unexpected error, **When** any route fails, **Then** the error middleware returns `500 { "error": { "code": "INTERNAL_ERROR", "message": "..." } }` — the exact envelope shape, always.

## Tasks / Subtasks

- [x] Task 1: Add `supertest` to `server/package.json` and add `test` script (AC: all)
  - [x] Add `supertest` to `devDependencies`, `@types/supertest` to `devDependencies`
  - [x] Add `"test": "vitest run"` and `"test:integration": "vitest run --reporter=verbose"` to scripts

- [x] Task 2: Create `server/src/config.ts` — env parsing (AC: 1, all)
  - [x] Parse `PORT` (integer, validated, default `3001`) and `DB_PATH` (default `./dev.db`) from `process.env`
  - [x] Fail-fast on invalid PORT (exit with descriptive message)
  - [x] Export `config` object with `port: number` and `dbPath: string`

- [x] Task 3: Create `server/src/errors.ts` — typed errors (AC: 3, 4, 6)
  - [x] Export `ValidationError extends Error` with `name = 'ValidationError'`
  - [x] Export `NotFoundError extends Error` with `name = 'NotFoundError'`

- [x] Task 4: Create `server/src/middleware/errorHandler.ts` (AC: 3, 4, 6)
  - [x] Four-argument Express error middleware `(err, _req, res, _next)`
  - [x] `ValidationError` → `400 { error: { code: 'VALIDATION_ERROR', message } }`
  - [x] `NotFoundError` → `404 { error: { code: 'NOT_FOUND', message } }`
  - [x] Anything else → `console.error(err)` + `500 { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } }`
  - [x] Write `server/src/middleware/errorHandler.test.ts` covering all three cases

- [x] Task 5: Create `server/src/db/connection.ts` — better-sqlite3 singleton (AC: 1)
  - [x] Lazy-init singleton: create DB on first call to `getDb()`; use `config.dbPath`
  - [x] Set `journal_mode = WAL` pragma on creation
  - [x] Export `getDb(): Database.Database` and `closeDb(): void` (used by tests to reset)

- [x] Task 6: Create `server/src/db/migrations/0001_create_tasks.sql` (AC: 1)
  - [x] `CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, description TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);`
  - [x] `CREATE INDEX IF NOT EXISTS idx_tasks_completed_created ON tasks (completed ASC, created_at DESC);`

- [x] Task 7: Create `server/src/db/migrate.ts` — migration runner (AC: 1)
  - [x] Read all `*.sql` files from `db/migrations/` dir in alphabetical order
  - [x] Execute each via `db.exec()` — idempotent because SQL uses `IF NOT EXISTS`
  - [x] Export `runMigrations(): void`

- [x] Task 8: Create `server/src/repo/taskRepo.ts` — CRUD with camelCase mapping (AC: 2, 5)
  - [x] Define internal `TaskRow` interface with snake_case fields (`id`, `description`, `completed: number`, `created_at`)
  - [x] `toDto(row: TaskRow): Task` maps `completed: 0/1 → boolean`, `created_at → createdAt` — ONLY mapping point in the whole server
  - [x] `insert(description: string): Task` — generates UUID via `crypto.randomUUID()`, ISO-8601 `createdAt` via `new Date().toISOString()`, inserts with prepared statement, returns DTO
  - [x] `findAll(): Task[]` — prepared SELECT ordered `completed ASC, created_at DESC`, maps via `toDto`
  - [x] ALL statements use `db.prepare(sql).run/all/get()` — never string-concatenated SQL
  - [x] Write `server/src/repo/taskRepo.test.ts` covering casing map + ordering (see Test Scenarios)

- [x] Task 9: Create `server/src/routes/tasks.ts` — GET + POST (AC: 2, 3, 4, 5)
  - [x] `GET /` → `taskRepo.findAll()` → `res.json(tasks)` (200 implicit)
  - [x] `POST /` → `taskInputSchema.safeParse(req.body)` → throw `ValidationError` on fail → `taskRepo.insert(description)` → `res.status(201).json(task)`
  - [x] All errors go through `next(err)` — routes NEVER format error responses directly
  - [x] Export `tasksRouter` (Express `Router`)

- [x] Task 10: Update `server/src/app.ts` — replace stub with full wiring (AC: all)
  - [x] Mount `tasksRouter` at `/api/tasks`
  - [x] Mount `errorHandler` as the LAST middleware (after routes)
  - [x] Keep `express.json({ limit: '100kb' })` body parser

- [x] Task 11: Update `server/src/index.ts` — add config import + migrations call (AC: 1)
  - [x] Import `config` from `./config` (replaces direct `process.env.PORT` reads)
  - [x] Call `runMigrations()` BEFORE `app.listen`
  - [x] Use `config.port` in `app.listen`
  - [x] Keep the existing `.on('error', ...)` handler intact

- [x] Task 12: Write integration tests `server/src/routes/tasks.routes.test.ts` (AC: 2–6)
  - [x] Set `process.env.DB_PATH = ':memory:'` at top of file before any imports
  - [x] `beforeEach`: `closeDb()` + `runMigrations()` for clean state
  - [x] Cover all integration test scenarios from Test Scenarios section

### Review Findings

- [x] [Review][Patch] GET /api/tasks unhandled synchronous DB exception — no try/catch, errors bypass errorHandler [server/src/routes/tasks.ts:8-10]
- [x] [Review][Patch] No test coverage for GET /api/tasks DB failure path [server/src/routes/tasks.routes.test.ts]
- [x] [Review][Patch] `parseInt` accepts trailing garbage in PORT value (e.g. `3001abc` → `3001` silently) [server/src/config.ts:1-2]
- [x] [Review][Patch] Dead `process.env.DB_PATH = ':memory:'` assignment has no effect after import hoisting — vitest.config.ts already handles this [server/src/repo/taskRepo.test.ts:3]
- [x] [Review][Defer] Migration runner lacks schema_migrations tracking — idempotent today via IF NOT EXISTS but unsafe for future DDL [server/src/db/migrate.ts] — deferred, pre-existing
- [x] [Review][Defer] Only first Zod validation issue surfaced to client [server/src/routes/tasks.ts:17] — deferred, pre-existing
- [x] [Review][Defer] No afterAll(closeDb) safety net in test files [server/src/db/connection.ts] — deferred, pre-existing
- [x] [Review][Defer] toDto treats any non-1 integer as false — SQLite schema constrains today [server/src/repo/taskRepo.ts:17] — deferred, pre-existing
- [x] [Review][Defer] __dirname undefined in ESM — currently CommonJS only [server/src/db/migrate.ts:7] — deferred, pre-existing
- [x] [Review][Defer] No test for missing migrations directory [server/src/db/migrate.ts] — deferred, pre-existing

## Dev Notes

### Critical: Server is CommonJS

`server/package.json` has `"type": "commonjs"` and `server/tsconfig.json` uses `module: CommonJS, moduleResolution: Node`. TypeScript `import` syntax compiles to `require()`. Do NOT use `.mjs` extensions or `import()` dynamic imports — stick to static `import` syntax throughout.

### File Map: What to Create vs Update

| File | Action | Notes |
|------|--------|-------|
| `server/src/config.ts` | **CREATE** | New — replaces direct env reads |
| `server/src/errors.ts` | **CREATE** | New |
| `server/src/middleware/errorHandler.ts` | **CREATE** | New |
| `server/src/middleware/errorHandler.test.ts` | **CREATE** | New |
| `server/src/db/connection.ts` | **CREATE** | New |
| `server/src/db/migrate.ts` | **CREATE** | New |
| `server/src/db/migrations/0001_create_tasks.sql` | **CREATE** | New |
| `server/src/repo/taskRepo.ts` | **CREATE** | New |
| `server/src/repo/taskRepo.test.ts` | **CREATE** | New |
| `server/src/routes/tasks.ts` | **CREATE** | New |
| `server/src/routes/tasks.routes.test.ts` | **CREATE** | New |
| `server/src/app.ts` | **UPDATE** | Replace stub with full wiring |
| `server/src/index.ts` | **UPDATE** | Add config + runMigrations(); preserve PORT error handling |
| `server/package.json` | **UPDATE** | Add supertest deps + test scripts |

### Exact Implementations

#### `server/src/config.ts`
```typescript
const rawPort = process.env.PORT ?? '3001';
const port = parseInt(rawPort, 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid PORT: "${rawPort}"`);
  process.exit(1);
}

export const config = {
  port,
  dbPath: process.env.DB_PATH ?? './dev.db',
};
```

#### `server/src/errors.ts`
```typescript
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
```

#### `server/src/middleware/errorHandler.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { ValidationError, NotFoundError } from '../errors';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ValidationError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.message } });
  } else if (err instanceof NotFoundError) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: err.message } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}
```

#### `server/src/db/connection.ts`
```typescript
import Database from 'better-sqlite3';
import { config } from '../config';

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(config.dbPath);
    _db.pragma('journal_mode = WAL');
  }
  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
```

#### `server/src/db/migrations/0001_create_tasks.sql`
```sql
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tasks_completed_created ON tasks (completed ASC, created_at DESC);
```

#### `server/src/db/migrate.ts`
```typescript
import fs from 'fs';
import path from 'path';
import { getDb } from './connection';

export function runMigrations(): void {
  const db = getDb();
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    db.exec(sql);
  }
}
```

#### `server/src/repo/taskRepo.ts`
```typescript
import { randomUUID } from 'crypto';
import type { Task } from '@task-app/shared';
import { getDb } from '../db/connection';

interface TaskRow {
  id: string;
  description: string;
  completed: number;
  created_at: string;
}

function toDto(row: TaskRow): Task {
  return {
    id: row.id,
    description: row.description,
    completed: row.completed === 1,
    createdAt: row.created_at,
  };
}

export function insert(description: string): Task {
  const db = getDb();
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO tasks (id, description, completed, created_at) VALUES (?, ?, 0, ?)'
  ).run(id, description, createdAt);
  return { id, description, completed: false, createdAt };
}

export function findAll(): Task[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC')
    .all() as TaskRow[];
  return rows.map(toDto);
}
```

#### `server/src/routes/tasks.ts`
```typescript
import { Router } from 'express';
import { taskInputSchema } from '@task-app/shared';
import * as taskRepo from '../repo/taskRepo';
import { ValidationError } from '../errors';

export const tasksRouter = Router();

tasksRouter.get('/', (_req, res) => {
  const tasks = taskRepo.findAll();
  res.json(tasks);
});

tasksRouter.post('/', (req, res, next) => {
  try {
    const result = taskInputSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    const task = taskRepo.insert(result.data.description);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});
```

#### `server/src/app.ts` (replacement)
```typescript
import express from 'express';
import { tasksRouter } from './routes/tasks';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(express.json({ limit: '100kb' }));
app.use('/api/tasks', tasksRouter);
app.use(errorHandler);
```

#### `server/src/index.ts` (update — preserve existing PORT error handling, move to config)
```typescript
import { app } from './app';
import { config } from './config';
import { runMigrations } from './db/migrate';

runMigrations();

app
  .listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  })
  .on('error', (err: NodeJS.ErrnoException) => {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  });
```

Note: PORT validation moves to `config.ts`. The existing PORT validation logic from Story 1.1 review is replicated exactly in `config.ts` — same guard `(!Number.isInteger(port) || port < 1 || port > 65535)`.

#### `server/package.json` additions
Add to `devDependencies`:
```json
"supertest": "^7.0.0",
"@types/supertest": "^6.0.0"
```
Add to `scripts`:
```json
"test": "vitest run",
"test:integration": "vitest run --reporter=verbose"
```

### Test Patterns

#### `server/src/repo/taskRepo.test.ts`
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

process.env.DB_PATH = ':memory:';

import { closeDb } from '../db/connection';
import { runMigrations } from '../db/migrate';
import * as taskRepo from './taskRepo';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => { closeDb(); });

describe('taskRepo.insert', () => {
  it('returns a DTO with boolean completed=false and camelCase fields', () => {
    const task = taskRepo.insert('Email the accountant');
    expect(task.completed).toBe(false);      // boolean, NOT 0
    expect(task.createdAt).toBeDefined();    // camelCase, NOT created_at
    expect(typeof task.id).toBe('string');
    expect(task.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  it('persists so findAll returns the inserted row', () => {
    taskRepo.insert('Task A');
    expect(taskRepo.findAll()).toHaveLength(1);
  });
});

describe('taskRepo.findAll ordering', () => {
  it('returns active tasks before completed tasks', () => {
    const a = taskRepo.insert('Active');
    // Manually complete one via direct SQL to avoid full PATCH in this story
    import Database from 'better-sqlite3';
    // NOTE: simpler to test ordering via two inserts + manual DB update
    // The ordering is covered by integration tests in tasks.routes.test.ts
  });

  it('returns empty array when no tasks', () => {
    expect(taskRepo.findAll()).toEqual([]);
  });
});
```

For ordering assertions that require `completed=1` rows, use the raw DB directly in tests:
```typescript
import { getDb } from '../db/connection';
// after inserting, do: getDb().prepare('UPDATE tasks SET completed=1 WHERE id=?').run(id)
```

#### `server/src/routes/tasks.routes.test.ts`
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';

process.env.DB_PATH = ':memory:';

import { app } from '../app';
import { closeDb } from '../db/connection';
import { runMigrations } from '../db/migrate';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => { closeDb(); });

describe('POST /api/tasks', () => {
  it('201 + task DTO on valid description', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'Email the accountant' });
    expect(res.status).toBe(201);
    expect(res.body.completed).toBe(false);
    expect(res.body.createdAt).toBeDefined();
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('400 VALIDATION_ERROR on empty description', async () => {
    const res = await request(app).post('/api/tasks').send({ description: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR on whitespace-only description', async () => {
    const res = await request(app).post('/api/tasks').send({ description: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR on description >500 chars', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'a'.repeat(501) });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/tasks', () => {
  it('200 [] on empty DB', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('active tasks precede completed tasks', async () => {
    await request(app).post('/api/tasks').send({ description: 'First' });
    // Get the inserted task id and manually complete it
    const list = (await request(app).get('/api/tasks')).body;
    const { getDb } = await import('../db/connection');
    getDb().prepare('UPDATE tasks SET completed=1 WHERE id=?').run(list[0].id);
    await request(app).post('/api/tasks').send({ description: 'Second (active)' });
    const ordered = (await request(app).get('/api/tasks')).body;
    expect(ordered[0].completed).toBe(false);  // active first
    expect(ordered[1].completed).toBe(true);   // completed last
  });

  it('returns camelCase fields with boolean completed', async () => {
    await request(app).post('/api/tasks').send({ description: 'Test' });
    const [task] = (await request(app).get('/api/tasks')).body;
    expect(task).toHaveProperty('createdAt');      // camelCase
    expect(task).not.toHaveProperty('created_at'); // never snake_case
    expect(typeof task.completed).toBe('boolean'); // never 0/1
  });
});
```

#### `server/src/middleware/errorHandler.test.ts`
```typescript
import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import { errorHandler } from './errorHandler';
import { ValidationError, NotFoundError } from '../errors';

function mockRes() {
  const res = { status: vi.fn(), json: vi.fn() } as unknown as Response;
  (res.status as ReturnType<typeof vi.fn>).mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  it('ValidationError → 400 VALIDATION_ERROR', () => {
    const res = mockRes();
    errorHandler(new ValidationError('bad'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR', message: 'bad' } });
  });

  it('NotFoundError → 404 NOT_FOUND', () => {
    const res = mockRes();
    errorHandler(new NotFoundError('nope'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'NOT_FOUND', message: 'nope' } });
  });

  it('unknown Error → 500 INTERNAL_ERROR', () => {
    const res = mockRes();
    errorHandler(new Error('boom'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  });
});
```

### Architecture Compliance

- **`@task-app/shared` ONLY** — import `Task`, `taskInputSchema`, `MAX_DESCRIPTION_LENGTH` from there. Never redefine these in server.
- **camelCase mapping at repo boundary ONLY** — `toDto()` in `taskRepo.ts` is the single place snake_case ↔ camelCase conversion happens. Routes, middleware, and tests only see camelCase DTOs.
- **Error envelope never varies** — always `{ error: { code, message } }`. Routes call `next(err)`, NEVER `res.json({ error: ... })` directly.
- **Prepared statements only** — `db.prepare(sql).run(...)` / `.all()` / `.get()`. Never `db.exec()` with interpolated user data.
- **UUID via `crypto.randomUUID()`** — built into Node.js 14.17+; no `uuid` package needed.
- **`errorHandler` must be the LAST `app.use()`** — Express identifies a 4-argument middleware as an error handler. If it's not last, it won't catch errors from routes registered after it.
- **DB WAL mode** — set in `connection.ts` at DB creation for better concurrent read performance.

### Previous Story Intelligence (Story 1.1)

- **`better-sqlite3` is v12.x** (not v9.x). Bumped for Node 26 compat. The installed version is `^12.0.0`. Confirmed in `server/package.json`.
- **Server is strictly CommonJS** — `"type": "commonjs"` in package.json, `module: CommonJS` in tsconfig. Use `import X from 'x'` (TypeScript syntax, compiled to `require`). Do NOT use `import('x')` dynamic imports or `.mjs` files.
- **`server/tsconfig.json` uses `moduleResolution: Node`** (not NodeNext). Path resolution follows classic Node algorithm.
- **No dotenv wired** — intentionally deferred (see deferred-work.md). `config.ts` uses `process.env.DB_PATH ?? './dev.db'` as default. SQLite file created in the process working directory (project root when run via `npm run dev`).
- **Port validation was reviewed** in Story 1.1 and fixed. The same guard logic (`!Number.isInteger(port) || port < 1 || port > 65535`) moves into `config.ts` in this story. The old index.ts inline validation is removed and replaced by the `config` import.
- **`server/src/index.ts` current state** — already has `.on('error', ...)` handler. PRESERVE this. Only add: import of `config`, import of `runMigrations`, call `runMigrations()` before `app.listen`, use `config.port`.
- **`server/src/app.ts` current state** — has stub `GET /api/tasks` returning `[]`. This ENTIRE file is replaced with the full implementation above.
- **vitest already in devDependencies** — do not re-add it. Just add `supertest` and `@types/supertest`.

### Project Structure Notes

New files to create (per architecture):
```
server/src/
├── config.ts                           (NEW)
├── errors.ts                           (NEW)
├── app.ts                              (UPDATE — replace stub)
├── index.ts                            (UPDATE — add config + migrations)
├── db/
│   ├── connection.ts                   (NEW)
│   ├── migrate.ts                      (NEW)
│   └── migrations/
│       └── 0001_create_tasks.sql       (NEW)
├── middleware/
│   ├── errorHandler.ts                 (NEW)
│   └── errorHandler.test.ts            (NEW)
├── repo/
│   ├── taskRepo.ts                     (NEW)
│   └── taskRepo.test.ts                (NEW)
└── routes/
    ├── tasks.ts                        (NEW)
    └── tasks.routes.test.ts            (NEW)
```

### References

- Architecture: server layering (routes → repo) — [Source: architecture.md#Service Boundaries (server)]
- Architecture: error envelope shape — [Source: architecture.md#Format Patterns > API Response Formats]
- Architecture: camelCase on the wire, single repo mapping — [Source: architecture.md#API Naming Conventions]
- Architecture: error handling patterns — [Source: architecture.md#Error Handling Patterns]
- Architecture: SQLite via better-sqlite3, migration approach — [Source: architecture.md#Data Architecture]
- Architecture: complete directory structure — [Source: architecture.md#Complete Project Directory Structure]
- Epics: Story 1.2 AC and test scenarios — [Source: epics.md#Story 1.2]
- Epics: AR4 (SQLite schema), AR5 (migrations), AR6 (REST routes), AR7 (error envelope), AR8 (camelCase), AR9 (layering) — [Source: epics.md#Additional Requirements]
- Deferred: dotenv not wired, CORS deferred — [Source: deferred-work.md]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `process.env.DB_PATH = ':memory:'` before imports does not work with esbuild (vitest/Vite) because imports are hoisted above module body. Fixed by adding `server/vitest.config.ts` with `env: { DB_PATH: ':memory:' }` so the env var is set before any modules load.

### Completion Notes List

- All 6 ACs satisfied. 15 tests pass (3 unit + 5 repo + 7 integration). 0 regressions.
- Added `server/vitest.config.ts` to set `DB_PATH=:memory:` globally for tests — required because esbuild hoists ESM imports above inline `process.env` assignments.
- camelCase mapping isolated to `taskRepo.ts:toDto()` only; no snake_case leaks to routes or tests.
- errorHandler registered last in `app.ts` per Express 4-arg middleware contract.

### File List

- server/package.json (modified)
- server/vitest.config.ts (created)
- server/src/config.ts (created)
- server/src/errors.ts (created)
- server/src/app.ts (modified)
- server/src/index.ts (modified)
- server/src/db/connection.ts (created)
- server/src/db/migrate.ts (created)
- server/src/db/migrations/0001_create_tasks.sql (created)
- server/src/middleware/errorHandler.ts (created)
- server/src/middleware/errorHandler.test.ts (created)
- server/src/repo/taskRepo.ts (created)
- server/src/repo/taskRepo.test.ts (created)
- server/src/routes/tasks.ts (created)
- server/src/routes/tasks.routes.test.ts (created)

## Change Log

- 2026-06-09: Story 1.2 implemented — SQLite persistence, migration runner, taskRepo (camelCase DTO), POST/GET /api/tasks, error middleware. 15 tests added (3 unit, 5 repo, 7 integration). Added vitest.config.ts for test DB isolation.
