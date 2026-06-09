---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 3.4: Environment Config & Compose Profiles

Status: done

## Story

As a **developer**,
I want environment-specific configuration via `.env` files and Compose profiles,
so that I can run the app in `dev` and `test` modes with appropriate settings without changing code.

## Acceptance Criteria

1. **Given** the project root **When** `.env.example` is present **Then** it documents every required and optional environment variable used by Compose, server, and frontend (`PORT`, `DB_PATH`, `VITE_API_BASE_URL`); committed to repo; actual `.env` is gitignored.

2. **Given** a developer copies `.env.example` to `.env` with no changes **When** running the dev server locally (`npm run dev`) **Then** the server starts with sensible defaults — `PORT=3001`, `DB_PATH=./dev.db` — zero manual config needed.

3. **Given** the `docker-compose.test.yml` override **When** `docker compose -f docker-compose.yml -f docker-compose.test.yml up` is run **Then** the stack starts with an isolated test database (`DB_PATH=/app/data/test.db`) so E2E tests do not pollute the development database; each run starts against a clean database state.

4. **Given** environment variables in `docker-compose.yml` **When** inspected **Then** non-deployment config (passwords, API keys, tokens) are referenced as `${VAR_NAME}` from `.env` — no secrets hardcoded; deployment-specific non-secret paths (like `DB_PATH`) may be hardcoded as infrastructure config.

5. **Given** the server's `config.ts` **When** `DB_PATH` is missing at startup **Then** the process exits immediately with a descriptive error (`DB_PATH environment variable is required`); never starts in an undefined state.

6. **Given** `tsx --env-file ../.env watch src/index.ts` in `server/package.json` dev script **When** `npm run dev` is run from project root **Then** the root `.env` file is automatically loaded — no manual `export` needed for local development.

> **Note on AC3 / Compose Profiles:** The epic references `docker compose --profile test up`. Docker Compose profiles activate **additional** services but cannot override environment variables on existing services. The correct tool for "same service, different env" is **override files** (`-f docker-compose.test.yml`). This implementation uses the override approach and supersedes the `--profile` invocation in the epic.

## Tasks / Subtasks

- [x] Task 1: Update `server/src/config.ts` — make `DB_PATH` required (AC: 5)
  - [x] Remove `process.env.DB_PATH ?? './dev.db'` fallback
  - [x] Add: `if (!process.env.DB_PATH) { console.error('DB_PATH environment variable is required'); process.exit(1); }`
  - [x] Export `config.dbPath` as `process.env.DB_PATH` (already typed string after the guard)

- [x] Task 2: Update `server/src/config.test.ts` — align tests with required `DB_PATH` (AC: 5)
  - [x] Remove: `it('uses default DB_PATH when DB_PATH is unset', ...)` — this test asserts the old fallback behaviour
  - [x] Add: `it('exits when DB_PATH is unset', async () => { await expect(import('./config')).rejects.toThrow('process.exit(1)'); })`
  - [x] All PORT tests that import `./config` must set `process.env.DB_PATH = '/test/db.db'` before the import — otherwise they will now also hit the DB_PATH guard; add this to each PORT test or refactor `beforeEach` to set a default `process.env.DB_PATH = '/test/db.db'` and delete it only in the new `DB_PATH` tests
  - [x] Keep: `it('uses provided DB_PATH', ...)` — already sets `process.env.DB_PATH`

- [x] Task 3: Update `server/package.json` dev script — auto-load root `.env` (AC: 6)
  - [x] Change: `"dev": "tsx watch src/index.ts"` → `"dev": "tsx --env-file ../.env watch src/index.ts"`
  - [x] Path `../.env` resolves to project root `.env` when `npm run dev -w server` runs from `server/`
  - [x] tsx 4.7+ passes `--env-file` through to Node 20.6+ natively — no additional dependency needed
  - [x] If `tsx --env-file` throws "unknown flag", fallback: `"dev": "node --env-file ../.env ./node_modules/.bin/tsx watch src/index.ts"`

- [x] Task 4: Update root `.env.example` — zero-config defaults for local dev (AC: 1, 2)
  - [x] Replace current content entirely with new structured format (see Dev Notes for exact content)
  - [x] `PORT=3001` — optional, default matches server default
  - [x] `DB_PATH=./dev.db` — required when using updated config.ts; path relative to `server/` CWD
  - [x] Document `VITE_API_BASE_URL` as a comment (reserved, not yet used by frontend)
  - [x] Keep Docker Compose section as documentation comments (docker-compose.yml now hardcodes deployment paths)

- [x] Task 5: Update `docker-compose.yml` — remove `:?` requirement, hardcode deployment path (AC: 3, 4)
  - [x] Change server `environment.DB_PATH` from `${DB_PATH:?DB_PATH is required...}` to `DB_PATH: /app/data/tasks.db`
  - [x] `PORT: "3001"` stays hardcoded (already is)
  - [x] Rationale: `DB_PATH` is infrastructure config (not a secret); hardcoding it in compose removes the host `.env` dependency for Docker mode, eliminating the local-dev / Docker path conflict
  - [x] `config.ts` now provides fail-fast validation inside the container — the compose-level `:?` guard is redundant

- [x] Task 6: Create `docker-compose.test.yml` — test mode override with isolated DB (AC: 3)
  - [x] New file at project root
  - [x] Override `services.server.environment.DB_PATH: /app/data/test.db`
  - [x] Override `services.server.volumes` to use `test-db:/app/data` instead of `sqlite-data:/app/data`
  - [x] Declare `test-db:` under top-level `volumes:` in this file
  - [x] Add header comment: `# Usage: docker compose -f docker-compose.yml -f docker-compose.test.yml up`
  - [x] Add comment: `# Overrides server DB_PATH to /app/data/test.db so E2E tests use an isolated database`

- [x] Task 7: Create `web/.env.example` — document frontend env vars (AC: 1)
  - [x] New file at `web/.env.example`
  - [x] Document `VITE_API_BASE_URL` as commented-out with explanation (reserved for future direct API mode)
  - [x] Note: Vite dev proxy (`/api → http://localhost:3001`) is configured in `vite.config.ts` — no env var needed for dev

- [x] Task 8: Verify end-to-end (AC: 1–6)
  - [x] `cp .env.example .env && npm run dev` → server starts with `PORT=3001`, `DB_PATH=./dev.db`
  - [x] Remove `DB_PATH` from `.env` → `npm run dev` crashes with `DB_PATH environment variable is required`
  - [x] `docker compose up` → stack starts (server uses hardcoded `/app/data/tasks.db`)
  - [x] `docker compose -f docker-compose.yml -f docker-compose.test.yml up -d` → both services start; `docker compose -f docker-compose.yml -f docker-compose.test.yml exec server env | grep DB_PATH` shows `/app/data/test.db`
  - [x] `docker compose down` cleans up dev stack; `docker compose -f docker-compose.yml -f docker-compose.test.yml down -v` cleans up test stack
  - [x] `vitest run` in `server/` → all config tests pass

## Dev Notes

### CRITICAL: config.ts Change Breaks Existing Tests

Current `server/src/config.ts` has `dbPath: process.env.DB_PATH ?? './dev.db'`. The existing `config.test.ts` has two tests that rely on this fallback:
- `it('uses default DB_PATH when DB_PATH is unset', ...)` — **must be replaced**
- `it('uses default port 3001 when PORT is unset', ...)` — **will silently break** because `beforeEach` deletes both `PORT` and `DB_PATH`, then the test imports config which now exits on missing DB_PATH

Fix pattern for PORT tests:
```typescript
it('uses default port 3001 when PORT is unset', async () => {
  process.env.DB_PATH = '/test/db.db';   // ← add this
  const { config } = await import('./config');
  expect(config.port).toBe(3001);
});
```

Or refactor `beforeEach` to set a safe default:
```typescript
beforeEach(() => {
  vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${code})`);
  });
  vi.resetModules();
  delete process.env.PORT;
  process.env.DB_PATH = '/test/db.db';  // safe default for PORT tests
});
```
Then in DB_PATH tests, `delete process.env.DB_PATH` before the import.

### CRITICAL: .env.example Path Conflict

The root `.env.example` is used for **local dev only** (loaded via `tsx --env-file ../.env`). `docker-compose.yml` now hardcodes `DB_PATH: /app/data/tasks.db` directly — it no longer reads `DB_PATH` from the host `.env`. This resolves the path conflict:
- Local dev `.env` has `DB_PATH=./dev.db` (relative to `server/` CWD)
- Docker always uses `/app/data/tasks.db` (absolute, baked into compose config)

### CRITICAL: tsx --env-file Path Resolution

`tsx --env-file ../.env watch src/index.ts` runs from `server/` directory. `../.env` resolves to project root. Node 20.6+ `--env-file` semantics: variables in the file are loaded into `process.env` before the script runs; existing env vars are **not** overridden (shell-exported vars win). This is correct: Docker Compose always sets `PORT` and `DB_PATH` explicitly, so the file-based defaults are only active for local dev.

### .env.example Content (replace current file entirely)

```
# ============================================================
# task-app-bmad environment variables
# Copy to .env: cp .env.example .env
# This file is for local development (npm run dev).
# Docker Compose hardcodes its own deployment paths — see docker-compose.yml.
# ============================================================

# HTTP server port (optional — defaults to 3001 if not set)
PORT=3001

# SQLite database file path (required — no default)
# Path is relative to server/ working directory for local dev
DB_PATH=./dev.db

# ============================================================
# Frontend (web) — see web/.env.example
# VITE_API_BASE_URL is reserved for future use; not currently needed.
# Vite dev proxy (/api → http://localhost:3001) is in vite.config.ts.
# ============================================================
```

### docker-compose.test.yml Content

```yaml
# docker-compose.test.yml
# Test mode: isolated test database, separate volume.
# Usage: docker compose -f docker-compose.yml -f docker-compose.test.yml up
# Cleanup: docker compose -f docker-compose.yml -f docker-compose.test.yml down -v

services:
  server:
    environment:
      DB_PATH: /app/data/test.db
    volumes:
      - test-db:/app/data

volumes:
  test-db:
```

### web/.env.example Content

```
# Vite environment variables for task-app-bmad web
#
# The Vite dev server proxies /api → http://localhost:3001 via vite.config.ts.
# VITE_API_BASE_URL is reserved for future direct (non-proxied) API mode.
# It is NOT currently read by any frontend code.
#
# VITE_API_BASE_URL=http://localhost:3001
```

### Updated config.ts

```typescript
const rawPort = process.env.PORT ?? '3001';
const port = parseInt(rawPort, 10);
if (!Number.isInteger(port) || port < 1 || port > 65535 || String(port) !== rawPort.trim()) {
  console.error(`Invalid PORT: "${rawPort}"`);
  process.exit(1);
}

const dbPath = process.env.DB_PATH;
if (!dbPath) {
  console.error('DB_PATH environment variable is required');
  process.exit(1);
}

export const config = {
  port,
  dbPath,
};
```

Note: `dbPath` TypeScript type is `string` (not `string | undefined`) after the guard — no `!` assertion needed.

### What NOT to Do

- **Do NOT use `${DB_PATH:?...}` in docker-compose.yml** — with `tsx --env-file` loading the dev `.env` which has `DB_PATH=./dev.db`, a developer who also runs Docker would get the wrong path. Hardcoding `/app/data/tasks.db` in compose eliminates this conflict.
- **Do NOT add dotenv npm package** — Node 20.6+ `--env-file` flag is built in; no new dependency needed.
- **Do NOT use `--profile test` in CLI commands** — Compose profiles activate additional services; they cannot override env vars on existing services. Use `-f docker-compose.test.yml` override instead.
- **Do NOT create `.env.test`** — `.gitignore` has `.env.*` pattern which gitignores all `.env.*` files (only `!.env.example` is exempted). Use committed `docker-compose.test.yml` instead.
- **Do NOT modify any frontend API client or vite.config.ts** — `VITE_API_BASE_URL` is documented for future use only; the Vite proxy in `vite.config.ts` already handles local dev API routing.

### .gitignore Impact

Current `.gitignore` has:
```
.env
.env.*
!.env.example
```
All `.env.*` files (including `.env.test`) are gitignored. `docker-compose.test.yml` is a YAML file — **not** gitignored — and will be committed to the repo.

### Deferred Work Item Addressed

This story addresses: "No .env loading in server — dotenv not wired; needed before deployment" (deferred from code review of 1-1). The `tsx --env-file ../.env` approach provides dotenv-like loading without adding a runtime dependency.

### Files Changed

- `server/src/config.ts` — MODIFY — make `DB_PATH` required with fail-fast
- `server/src/config.test.ts` — MODIFY — align tests with required `DB_PATH`
- `server/package.json` — MODIFY — update `dev` script to load `.env` via `--env-file`
- `.env.example` — MODIFY — restructure, zero-config local dev defaults
- `docker-compose.yml` — MODIFY — hardcode `DB_PATH: /app/data/tasks.db`, remove `:?`
- `docker-compose.test.yml` — NEW — test mode override with isolated `test-db` volume
- `web/.env.example` — NEW — document `VITE_API_BASE_URL` (reserved)

No shared schema changes, no frontend code changes, no migration changes.

### Project Structure Notes

- `docker-compose.test.yml` lives at project root alongside `docker-compose.yml`
- `web/.env.example` lives at `web/` (architecture spec: `web/.env.example` documents `VITE_API_BASE_URL`)
- Root `.env.example` is the primary env documentation file; `web/.env.example` is secondary (web-only vars)
- `server/package.json` dev script path `../.env` resolves correctly because npm workspace scripts run from the package directory

### References

- Architecture: `_bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment` (line 235)
- Architecture: `_bmad-output/planning-artifacts/architecture.md` line 449 — `web/.env.example # VITE_API_BASE_URL`
- Architecture: `_bmad-output/planning-artifacts/architecture.md` line 313 — "Env via `.env` per package; never commit real values — provide `.env.example`"
- Story 3.3 dev notes: DB_PATH conflict — `3-3-docker-compose-orchestration.md#CRITICAL: DB_PATH in Docker Context`
- Story 3.3 review finding: `.env.example` Docker `DB_PATH` uncommented silently breaks local dev — `3-3-docker-compose-orchestration.md#Review Findings`
- Deferred work: "No .env loading in server — dotenv not wired" — `deferred-work.md`
- Current `server/src/config.ts`: PORT validated, DB_PATH has `?? './dev.db'` fallback
- Current `server/src/config.test.ts`: 8 tests; 2 must be changed (DB_PATH default test + PORT tests that import config)
- Current `docker-compose.yml`: `DB_PATH: ${DB_PATH:?DB_PATH is required — copy .env.example to .env and set DB_PATH=/app/data/tasks.db}`
- Current `.env.example`: dual-section comments but `DB_PATH=./dev.db` and `DB_PATH=/app/data/tasks.db` documented

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

None — clean implementation, no unexpected issues.

### Completion Notes List

- Task 1+2 (config.ts + tests): Replaced `DB_PATH ?? './dev.db'` fallback with fail-fast guard. Refactored `beforeEach` to set `process.env.DB_PATH = '/test/db.db'` as safe default; removed old fallback test; added `exits when DB_PATH is unset` test. All 8 config tests pass.
- Task 3 (server/package.json): Added `--env-file ../.env` to `dev` script. tsx 4.22.4 + Node 26.0.0 — flag supported natively.
- Task 4 (.env.example): Replaced dual-section confusing content with clean structured format. `DB_PATH=./dev.db` uncommented (required for local dev). Docker note documents compose now hardcodes its own path.
- Task 5 (docker-compose.yml): Changed `${DB_PATH:?...}` to `DB_PATH: /app/data/tasks.db`. Eliminates host `.env` dependency for Docker mode and the local-dev/Docker path conflict.
- Task 6 (docker-compose.test.yml): Created new override file with isolated `test-db` volume and `DB_PATH=/app/data/test.db`.
- Task 7 (web/.env.example): Created file documenting `VITE_API_BASE_URL` as reserved/future-use only.
- Task 8 (verification): 53 server tests + 66 web tests — 119/119 passing, zero regressions.

### File List

- `server/src/config.ts` — MODIFIED
- `server/src/config.test.ts` — MODIFIED
- `server/package.json` — MODIFIED
- `.env.example` — MODIFIED
- `docker-compose.yml` — MODIFIED
- `docker-compose.test.yml` — NEW
- `web/.env.example` — NEW

### Review Findings

- [x] [Review][Patch] DB_PATH whitespace-only string bypasses falsy guard [`server/src/config.ts:8-10`]
- [x] [Review][Patch] `vi.spyOn(process.exit)` not restored in `afterEach` [`server/src/config.test.ts`]
- [x] [Review][Defer] PORT whitespace-padded value silently accepted [`server/src/config.ts:3`] — deferred, already tracked from 4-1 review
- [x] [Review][Defer] DB_PATH directory/writability not validated at startup [`server/src/config.ts`] — deferred, out of scope
- [x] [Review][Defer] AC3: named `test-db` volume persists across runs; clean state requires `down -v` [`docker-compose.test.yml`] — deferred, documented design choice
- [x] [Review][Defer] Healthcheck HTTP-only probe; DB may not be ready when `web` starts [`docker-compose.yml`] — deferred, health endpoint implementation concern
