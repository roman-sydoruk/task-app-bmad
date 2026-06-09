---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 4.5: Developer README & Onboarding Guide

Status: done

## Story

As a **new developer**,
I want a clear README that explains how to set up and run the project,
so that I can go from a fresh clone to a running app without guesswork.

## Acceptance Criteria

**AC1** — README contains all required sections:
- Given a developer clones the repository
- When they read `README.md` at the project root
- Then they find: prerequisites (Node.js version, Docker), one-command local setup (`cp .env.example .env && npm install && npm run dev`), one-command Docker setup (`docker compose up`), how to run tests (`npm test`, `npm run test:e2e -w e2e`), and project structure overview (`shared/`, `server/`, `web/`, `e2e/`)

**AC2** — Local dev steps are zero-friction:
- Given the README section on local development
- When the developer follows the steps exactly on a clean machine (Node.js only, no other config)
- Then the app is running and accessible with no additional configuration beyond copying `.env.example` to `.env`

**AC3** — Docker steps work end-to-end:
- Given the README section on Docker
- When the developer follows the steps
- Then `docker compose up` brings up the full stack; the README notes that `.env` is not required for Docker (Compose hardcodes its own env) but cross-references `.env.example` for local dev context

**AC4** — README includes planning artifacts link and dev architecture context:
- Given the README
- When reviewed
- Then it includes a link to `_bmad-output/` planning artifacts folder for architecture and design context; it documents the `npm run dev` concurrent startup behavior (Vite + Express via concurrently)

**AC5** — README.md committed to project root:
- The final `README.md` replaces the placeholder at the project root
- Covers prerequisites, local setup, Docker setup, test commands, and project structure

## Tasks / Subtasks

- [x] Task 1: Write `README.md` — prerequisites and quick-start sections (AC1, AC2)
  - [x] 1.1 Add **Prerequisites** section: Node.js ≥ 20 LTS, Docker Desktop (for Docker workflow only); npm is bundled with Node.js — no separate install needed
  - [x] 1.2 Add **Local Development** section:
    - Step 1: `cp .env.example .env` (sets `PORT=3001` and `DB_PATH=./dev.db`; required for `tsx --env-file ../.env` in the server dev script)
    - Step 2: `npm install` at project root (installs all four workspaces: `shared`, `server`, `web`, `e2e`)
    - Step 3: `npm run dev` at project root — starts both services concurrently via `concurrently`
    - Document ports: web → `http://localhost:5173`, API → `http://localhost:3001`
    - Note: `npm run dev` first builds `shared` then starts server (tsx watch) + web (Vite) concurrently
  - [x] 1.3 Add **Docker** section:
    - Single command: `docker compose up` (no `.env` needed — Compose hardcodes `PORT=3001` and `DB_PATH=/app/data/tasks.db`)
    - Document ports: web → `http://localhost:3000`, backend health → `http://localhost:4000/health`
    - Cross-reference `.env.example` for local dev context (per AC3)
    - Persistence note: `docker compose down` preserves data; `docker compose down -v` removes the `sqlite-data` volume
    - Build note: first run builds images; subsequent runs use cache
  - [x] 1.4 Add **Running Tests** section:
    - `npm test` — shared workspace unit tests only (Vitest)
    - `npm run test -w server` — server unit + integration tests (Vitest + supertest)
    - `npm run test -w web` — web component tests (Vitest + Testing Library)
    - `npm run test:coverage` — coverage report for all three workspaces
    - `npm run test:e2e -w e2e` — Playwright E2E tests (requires app running or `webServer` in config)
    - Note: root `npm test` only runs shared; use per-workspace commands for server/web
  - [x] 1.5 Add **Project Structure** section with annotated tree:
    - `shared/` — Zod schemas + inferred TypeScript types (`@task-app/shared`); single source of truth for validation
    - `server/` — Express REST API + SQLite via better-sqlite3; migrations in `server/src/db/migrations/`
    - `web/` — Vite + React SPA; TanStack Query for server state; shadcn/ui components
    - `e2e/` — Playwright end-to-end tests

- [x] Task 2: Add planning artifacts link and architecture context (AC4)
  - [x] 2.1 Add **Architecture & Design** section (or inline references) pointing to:
    - `_bmad-output/planning-artifacts/architecture.md` — full technical architecture
    - `_bmad-output/planning-artifacts/epics.md` — epic + story breakdown with AC and test scenarios
    - `_bmad-output/planning-artifacts/ux-designs/` — UX design docs
  - [x] 2.2 Add brief **API Endpoints** table inline (matches architecture AR6):
    - `GET /api/tasks` — list all tasks (active first, newest within group)
    - `POST /api/tasks` — create task
    - `PATCH /api/tasks/:id` — update description and/or completion
    - `DELETE /api/tasks/:id` — delete task
    - `GET /health` — server health check

- [x] Task 3: Verify README accuracy against actual project state
  - [x] 3.1 Run `cp .env.example .env` + `npm install` + `npm run dev` at project root; confirm both services start cleanly
  - [x] 3.2 Confirm web is accessible at `http://localhost:5173` and API at `http://localhost:3001/health`
  - [x] 3.3 Run `npm run test -w server` and `npm run test -w web`; confirm they pass
  - [x] 3.4 Verify all file paths and commands in README match the actual project

### Review Findings

- [ ] [Review][Decision] Local setup — three separate commands vs. spec-mandated single chained command — AC1 specifies `cp .env.example .env && npm install && npm run dev` as a one-liner; README presents three separate lines. Decide: keep three separate steps (clearer UX) or collapse to the single chained form.
- [x] [Review][Patch] `concurrently` package not named in `npm run dev` description — AC4 requires "Vite + Express via concurrently"; README uses "concurrently" only as an adverb, not naming the `concurrently` npm package [README.md]
- [x] [Review][Patch] `.gitignore` missing WAL journal file patterns `*.db-shm` and `*.db-wal` — `server/dev.db-shm` and `server/dev.db-wal` exist in the working tree and would be tracked if staged [.gitignore]
- [x] [Review][Defer] Docker `/health` route existence not verifiable from this diff — healthcheck in docker-compose.yml targets `/health`; route was implemented in story 3-1 (done) but not in scope of this diff [docker-compose.yml] — deferred, pre-existing
- [x] [Review][Defer] `tsx --env-file` silent failure if `.env` is absent — error message from config.ts gives no remediation hint pointing to `cp .env.example .env`; pre-existing tooling behavior [server/src/config.ts] — deferred, pre-existing
- [x] [Review][Defer] `vite preview` + `npm run start -w server` combination not loading `.env` — `start` script has no `--env-file` flag; undocumented scenario, not in README scope [server/package.json:9] — deferred, pre-existing

## Dev Notes

### The Only File Changed

`README.md` at the project root — the existing file is a two-line placeholder (`# tasks-app\nTask manager`). **Replace it entirely.** No other files are touched.

### Critical Port Mappings

| Mode | Web | API (server) |
|------|-----|--------------|
| Local dev (`npm run dev`) | `http://localhost:5173` | `http://localhost:3001` |
| Docker (`docker compose up`) | `http://localhost:3000` | `http://localhost:4000` (mapped from container 3001) |

In Docker, the browser never calls 4000 directly — nginx proxies `/api/*` to the server container internally. The `4000` port is only for direct health checks from the host.

### .env Usage

- **Local dev** — REQUIRED: `cp .env.example .env` before `npm run dev`
  - Server dev script: `tsx --env-file ../.env watch src/index.ts` — loads `.env` from project root
  - `.env.example` defaults: `PORT=3001`, `DB_PATH=./dev.db` (relative to `server/` working dir → creates `server/dev.db`)
- **Docker** — NOT required: `docker-compose.yml` hardcodes `PORT=3001` and `DB_PATH=/app/data/tasks.db` inline
  - Cross-reference `.env.example` in README for developer awareness, but don't say Docker requires it

### Test Command Reality (from deferred-work.md)

Root `npm test` only runs the `shared` workspace due to the root `package.json` script:
```json
"test": "npm run test -w shared"
```
Do NOT say "run `npm test` to run all tests" — it's inaccurate. The README must clarify this per-workspace structure.

Full test run:
```bash
npm run test -w shared   # shared Zod schema tests
npm run test -w server   # server unit + supertest integration
npm run test -w web      # React component + hook tests
npm run test:e2e -w e2e  # Playwright E2E
```

Coverage:
```bash
npm run test:coverage    # runs coverage for shared, server, and web (all three)
```

### npm run dev — How it Works

From root `package.json`:
```json
"dev": "npm run build -w shared && concurrently \"npm run dev -w server\" \"npm run dev -w web\""
```
1. Builds `shared` package first (so both server and web can import from `@task-app/shared`)
2. Then concurrently starts:
   - `server`: `tsx --env-file ../.env watch src/index.ts` (tsx hot-reload, loads `.env`)
   - `web`: `vite` (Vite HMR at port 5173, proxies `/api` → `http://localhost:3001`)

### Workspace Structure (for README tree)

```
task-app-bmad/
├── package.json          # root: npm workspaces, top-level scripts (dev, build, lint, test:coverage)
├── .env.example          # copy to .env for local dev (PORT=3001, DB_PATH=./dev.db)
├── docker-compose.yml    # full stack: docker compose up
├── shared/               # @task-app/shared — Zod schemas + TypeScript types
├── server/               # @task-app/server — Express API + SQLite
│   └── src/db/migrations/  # SQL migration files (run at server startup)
├── web/                  # @task-app/web — Vite + React SPA
└── e2e/                  # @task-app/e2e — Playwright E2E tests
```

### Planning Artifacts Links

- `_bmad-output/planning-artifacts/architecture.md` — comprehensive architecture decision document
- `_bmad-output/planning-artifacts/epics.md` — epic/story breakdown, AC, and test scenarios
- `_bmad-output/planning-artifacts/ux-designs/` — UX design and interaction specifications

### Node.js Version

The server Dockerfile pins `node:20-slim`. Use **Node.js 20 LTS** as the stated minimum in the README — this matches the Docker base image and is the LTS baseline for the TypeScript/Vitest/Vite versions used.

### Docker Image Build

First `docker compose up` builds both images (server multi-stage TS build + web nginx multi-stage Vite build). This takes ~30–60s on first run. Subsequent runs use cached layers. The README should warn about first-run build time.

### What NOT to Include

- Do not add badges, shields.io links, or screenshots — the spec doesn't call for them and they add maintenance burden
- Do not document internal implementation details (TanStack Query, shadcn, etc.) beyond what's in the structure overview
- Do not duplicate architecture content — just link to `_bmad-output/planning-artifacts/`
- Do not describe the test scenarios or E2E flows — just the commands to run them

### References

- [Source: architecture.md#Infrastructure-&-Deployment] — Docker, local dev, port/build details
- [Source: epics.md#Story-4.5] — acceptance criteria and test scenarios
- [Source: package.json scripts] — exact commands: `dev`, `build`, `test`, `test:coverage`
- [Source: server/package.json scripts] — `test`, `test:coverage`, `test:integration`
- [Source: e2e/package.json scripts] — `test:e2e`
- [Source: .env.example] — PORT=3001, DB_PATH=./dev.db; note about docker-compose hardcoding
- [Source: docker-compose.yml] — ports 3000/4000, sqlite-data volume, no .env required
- [Source: deferred-work.md] — root `npm test` runs shared only; per-workspace pattern

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Completion Notes List

- Replaced two-line placeholder README.md with complete developer onboarding guide
- All AC1–AC5 satisfied: prerequisites, local dev, Docker, tests, project structure, API table, planning artifacts links
- Commands verified against actual package.json scripts (root, server, web, e2e)
- Port mappings verified against docker-compose.yml (web→3000, server health→4000) and vite.config/server dev script (web→5173, API→3001)
- .env.example contents confirmed; Docker .env independence confirmed
- Planning artifacts paths confirmed present: architecture.md, epics.md, ux-designs/
- Pre-existing issue noted (not introduced by this story): `server/dist/` contains compiled test files; Vitest without an `include` pattern picks them up as CJS modules and fails. 54 source tests pass; web 66 tests pass; shared 14 tests pass. Server test file failures existed before baseline_commit.

### File List

- README.md
