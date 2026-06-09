# task-app-bmad

A full-stack task management app — React + Vite frontend, Express + SQLite backend, packaged as an npm workspace monorepo with Docker support.

## Prerequisites

- **Node.js 20 LTS** (npm is bundled — no separate install needed)
- **Docker Desktop** — only required for the Docker workflow

## Local Development

```bash
cp .env.example .env          # sets PORT=3001 and DB_PATH=./dev.db
npm install                   # installs all four workspaces
npm run dev                   # builds shared, then starts server + web concurrently
```

What `npm run dev` does (via [`concurrently`](https://github.com/open-cli-tools/concurrently)):
1. Builds `shared` (`@task-app/shared`) so both server and web can import from it
2. Starts the Express server with hot-reload (`tsx watch`) at **http://localhost:3001**
3. Starts the Vite dev server at **http://localhost:5173** (proxies `/api` → `http://localhost:3001`)

> `.env` is required for local dev. The server script uses `tsx --env-file ../.env` to load it.

## Docker

```bash
docker compose up
```

No `.env` file required — `docker-compose.yml` hardcodes `PORT=3001` and `DB_PATH=/app/data/tasks.db`.

| Service | URL |
|---------|-----|
| Web UI | http://localhost:3000 |
| Backend health check | http://localhost:4000/health |

> The browser communicates with the backend through nginx (port 3000), which proxies `/api/*` to the server container internally. Port 4000 is exposed only for direct health checks from the host.

**Data persistence:**
- `docker compose down` — stops containers, preserves the `sqlite-data` volume
- `docker compose down -v` — stops containers and removes the volume (deletes all task data)

**First run:** both images are built from source (~30–60 s). Subsequent runs use cached layers.

See `.env.example` for the local dev environment variables (not used by Docker).

## Running Tests

```bash
npm test                       # shared workspace unit tests only (Vitest)
npm run test -w server         # server unit + integration tests (Vitest + supertest)
npm run test -w web            # web component tests (Vitest + Testing Library)
npm run test:coverage          # coverage report for shared, server, and web
npm run test:e2e -w e2e        # Playwright E2E tests (requires app running — start with npm run dev or docker compose up first)
```

> Root `npm test` only runs the `shared` workspace. Use per-workspace commands for `server` and `web`.

## Project Structure

```
task-app-bmad/
├── package.json              # root: npm workspaces, top-level scripts (dev, build, lint, test:coverage)
├── .env.example              # copy to .env for local dev (PORT=3001, DB_PATH=./dev.db)
├── docker-compose.yml        # full stack: docker compose up
├── shared/                   # @task-app/shared — Zod schemas + inferred TypeScript types; single source of truth for validation
├── server/                   # @task-app/server — Express REST API + SQLite via better-sqlite3
│   └── src/db/migrations/    # SQL migration files (applied at server startup)
├── web/                      # @task-app/web — Vite + React SPA; TanStack Query for server state; shadcn/ui components
└── e2e/                      # @task-app/e2e — Playwright end-to-end tests
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/tasks` | List all tasks (active first, newest within group) |
| `POST` | `/api/tasks` | Create a task |
| `PATCH` | `/api/tasks/:id` | Update description and/or completion status |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/health` | Server health check |

## Architecture & Design

Planning artifacts are in [`_bmad-output/planning-artifacts/`](./_bmad-output/planning-artifacts/):

- [`architecture.md`](./_bmad-output/planning-artifacts/architecture.md) — full technical architecture and decisions
- [`epics.md`](./_bmad-output/planning-artifacts/epics.md) — epic and story breakdown with acceptance criteria
- [`ux-designs/`](./_bmad-output/planning-artifacts/ux-designs/) — UX design and interaction specifications
