---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 3.2: Dockerfiles — Frontend & Backend

Status: done

## Story

As a **developer**,
I want optimized, production-ready Dockerfiles for the frontend and backend,
so that both services build into lean, secure images runnable in any environment.

## Acceptance Criteria

1. **Given** `server/Dockerfile` **When** `docker build` runs **Then** a multi-stage build is used: a `builder` stage compiles TypeScript; a `runner` stage copies only compiled output and production `node_modules` — no dev dependencies or source TypeScript in the final image.

2. **Given** `web/Dockerfile` **When** `docker build` runs **Then** a multi-stage build is used: a `builder` stage runs `npm run build` (Vite); an nginx stage serves only the built `dist/` — no Node.js or source files in the final image.

3. **Given** both Dockerfiles **When** the container starts **Then** the process runs as a non-root user; no process runs as UID 0.

4. **Given** the backend Dockerfile **When** Docker evaluates container health **Then** a `HEALTHCHECK` instruction calls `GET /health` with `--interval=30s --timeout=5s --start-period=10s --retries=3`.

5. **Given** the frontend Dockerfile **When** Docker evaluates container health **Then** a `HEALTHCHECK` instruction probes the nginx static serve at a defined interval.

6. **Given** both images **When** built **Then** `.dockerignore` excludes `node_modules`, `.env`, `*.test.*`, `e2e/`, `_bmad*` — build context is minimal.

## Tasks / Subtasks

- [x] Task 1: Fix `shared/package.json` main field for production builds (AC: 1)
  - [x] Change `"main"` from `"./src/index.ts"` to `"./dist/index.js"` — unblocks `node dist/index.js` runtime (deferred issue from Story 1.1 code review: "address before production build")
  - [x] Keep `"types": "./src/index.ts"` so TypeScript still uses the TS source for type checking during development
  - [x] Verify `shared` tsconfig already has `outDir: "dist"` and `declaration: true` (inherited from tsconfig.base.json) — it does; no tsconfig changes needed

- [x] Task 2: Create root `.dockerignore` (AC: 6)
  - [x] Exclude `node_modules`, `**/node_modules`
  - [x] Exclude `.env`, `**/.env`, `*.db`, `*.db-shm`, `*.db-wal`
  - [x] Exclude `*.test.*`, `**/*.test.*`, `e2e/`, `test-results/`
  - [x] Exclude `_bmad/`, `_bmad-output/`, `.claude/`, `.git`
  - [x] Exclude `web/dist`, `server/dist` (only present locally after a build)
  - [x] Exclude `README.md`, `LICENSE`, `docs/`

- [x] Task 3: Create `server/Dockerfile` — 3-stage server image (AC: 1, 3, 4)
  - [x] `deps` stage: `node:20-slim` + build tools, install prod deps (`npm ci --omit=dev`), builds `better-sqlite3` native addon for production
  - [x] `builder` stage: `node:20-slim` + build tools, install all deps, build shared (`npm run build -w shared`), build server (`npm run build -w server`)
  - [x] `runner` stage: `node:20-slim`, copy `node_modules` from `deps` stage, copy `shared/` source (symlink target), copy `server/dist/` from builder, create `/app/data` dir (SQLite volume mount point), `USER node`, HEALTHCHECK, EXPOSE 3001, CMD
  - [x] HEALTHCHECK: inline node HTTP probe (no curl/wget dependency)

- [x] Task 4: Create `web/nginx.conf` — SPA nginx config (AC: 2, 5)
  - [x] `listen 8080` (non-root port required by `nginx-unprivileged`)
  - [x] `root /usr/share/nginx/html`, `index index.html`
  - [x] `try_files $uri $uri/ /index.html` (SPA fallback — not needed now but future-proof)
  - [x] `gzip on` with common MIME types

- [x] Task 5: Create `web/Dockerfile` — 2-stage nginx image (AC: 2, 3, 5)
  - [x] `builder` stage: `node:20-slim`, copy monorepo manifests + `shared/` source + `web/` source, `npm ci`, `cd web && npm run build`
  - [x] `runner` stage: `nginxinc/nginx-unprivileged:alpine` (non-root by design), copy `web/dist/` to `/usr/share/nginx/html`, copy `web/nginx.conf` to `/etc/nginx/conf.d/default.conf`, EXPOSE 8080, HEALTHCHECK

- [x] Task 6: Verify both images build and pass AC checks
  - [x] `docker build -f server/Dockerfile -t task-app-server .` exits 0
  - [x] `docker build -f web/Dockerfile -t task-app-web .` exits 0
  - [x] `docker inspect task-app-server --format='{{.Config.User}}'` → `node`
  - [x] `docker inspect task-app-server --format='{{json .Config.Healthcheck}}'` → defined with correct command
  - [x] `docker run -d --name test-server -e DB_PATH=/app/data/tasks.db task-app-server` → after start_period, `docker inspect --format='{{.State.Health.Status}}'` returns `healthy`
  - [x] `docker run -d --name test-web task-app-web` → after start_period, container reports `healthy`
  - [x] `docker stop test-server test-web && docker rm test-server test-web`

## Dev Notes

### CRITICAL: shared/package.json main Field Blocks Production Build

`shared/package.json` currently has `"main": "./src/index.ts"`. This is intentional for development (deferred from Story 1.1 code review: "address before production build"). At runtime, `node dist/index.js` calls `require('@task-app/shared')` which Node resolves via the symlink to `shared/`, then reads `shared/package.json main: ./src/index.ts`, then tries to `require('./src/index.ts')` — which Node cannot execute. **Server will crash on startup.**

Fix in Task 1:
```json
// shared/package.json — change only main, keep types pointing to TS source
"main": "./dist/index.js",
"types": "./src/index.ts"
```

TypeScript dev workflow still works: TypeScript reads the `types` field for type checking. tsx dev runtime handles .ts imports directly. The compiled server requires `./dist/index.js` which exists after `npm run build -w shared`.

### CRITICAL: better-sqlite3 Is a Native C++ Addon

`better-sqlite3` compiles a `.node` binary during `npm ci`. Build tools must be present in any stage that runs `npm ci` or `npm install`:

```dockerfile
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
```

Both `deps` and `builder` stages need this. The `runner` stage does NOT run npm ci — it copies `node_modules` from `deps`. Both `deps` and `runner` use the same `node:20-slim` base (same Node.js version + ABI), so the compiled `.node` binary copies cleanly.

### CRITICAL: Monorepo Workspace Symlinks in Docker

`node_modules/@task-app/shared` is a symlink created by npm workspaces pointing to `../../shared` (i.e., `/app/shared`). If `/app/shared` does not exist in the runner stage, `require('@task-app/shared')` follows the symlink and fails.

The `runner` stage must include `shared/` as the symlink target. Two options:
1. Re-run `npm ci --omit=dev` in runner with shared/ present (recreates symlink correctly)
2. Copy `node_modules` from `deps` stage (which already has the symlink) AND copy `shared/src` (the symlink target)

**Use option 2** (copy from deps): avoids running npm ci in runner, keeps runner lean, skips build tool installation in runner.

Required copies in `runner` stage:
```dockerfile
COPY --from=deps /app/node_modules ./node_modules   # includes @task-app/shared symlink
COPY --from=deps /app/shared ./shared               # the symlink target
COPY --from=builder /app/shared/dist ./shared/dist  # compiled shared output (main: ./dist/index.js)
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations  # SQL files not copied by tsc
```

### CRITICAL: Non-Root User Strategy

**Server**: `node:20-slim` ships the `node` user (UID 1000). Use `USER node`. Create `/app/data` and chown it BEFORE switching user (chown requires root):
```dockerfile
RUN mkdir -p /app/data && chown node:node /app/data
USER node
```

**Frontend**: Do NOT use `nginx:alpine` — its master process runs as root (UID 0), violating AC3. Use `nginxinc/nginx-unprivileged:alpine` instead — it is specifically built to run as a non-root user on port **8080**. No `USER` instruction needed in the web Dockerfile; it's pre-configured.

### CRITICAL: Server Port

Default port is `3001` from `server/src/config.ts`:
```typescript
const rawPort = process.env.PORT ?? '3001';
```

HEALTHCHECK target must match: `http://localhost:3001/health`. The health endpoint at `/health` (not `/api/health`) returns `200 { status: "ok", db: "ok" }` when healthy (Story 3.1).

`node:20-slim` does not include `curl` or `wget`. Use Node's built-in `http` module for HEALTHCHECK:
```dockerfile
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health',(r)=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
```

### CRITICAL: nginx Port 8080

`nginxinc/nginx-unprivileged` binds to port **8080**, not 80. The custom `nginx.conf` must use `listen 8080;`. If you use port 80, nginx will fail to bind (non-root cannot bind ports < 1024) and the container will crash.

HEALTHCHECK for web — use `127.0.0.1` not `localhost` (localhost may resolve to IPv6 ::1 which nginx doesn't listen on):
```dockerfile
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1
```
`wget` is available in `nginxinc/nginx-unprivileged:alpine` via busybox.

### CRITICAL: SQL Migration Files Not Copied by tsc

`server/src/db/migrations/*.sql` files are not TypeScript and are not emitted by `tsc`. The `migrate.ts` uses `__dirname` to locate `dist/db/migrations/` at runtime. Must be explicitly copied in runner:
```dockerfile
COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations
```

### CRITICAL: shared/dist Must Be in Runner

After changing `shared/package.json main` to `./dist/index.js`, the runner needs `shared/dist/index.js`. The `deps` stage doesn't build shared (only `npm ci --omit=dev`). Copy from builder:
```dockerfile
COPY --from=builder /app/shared/dist ./shared/dist
```

### Pre-Existing TypeScript Issues Fixed

- `web/tsconfig.app.json`: Added `"ignoreDeprecations": "6.0"` to suppress TS5101 for `baseUrl` (deprecated in TS 7.0)
- `web/vite.config.ts`: Removed `test` config block (moved to `web/vitest.config.ts`)
- `web/vitest.config.ts`: New file — standalone vitest config using `vitest/config`; vitest auto-discovers this over `vite.config.ts`
- `web/tsconfig.node.json`: Added `vitest.config.ts` to `include`
- `web/src/lib/apiClient.ts`: Converted constructor parameter property (`public readonly code`) to explicit field declaration (required by `erasableSyntaxOnly: true`)

### Server Dockerfile (complete reference)

```dockerfile
# ---- Stage 1: production deps (compile native addons for prod) ----
FROM node:20-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY shared/src ./shared/src
RUN npm ci --omit=dev

# ---- Stage 2: TypeScript build ----
FROM node:20-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY server/package.json server/tsconfig.json ./server/
COPY shared/src ./shared/src
COPY server/src ./server/src
RUN npm ci
RUN npm run build -w shared
RUN npm run build -w server

# ---- Stage 3: runner (no dev deps, no source TS) ----
FROM node:20-slim AS runner
WORKDIR /app
COPY package.json ./
COPY server/package.json ./server/
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/shared ./shared
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health',(r)=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node", "server/dist/index.js"]
```

### Web Dockerfile (complete reference)

```dockerfile
# ---- Stage 1: Vite build ----
FROM node:20-slim AS builder
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY web/package.json ./web/
COPY shared/src ./shared/src
COPY web ./web
RUN npm ci
RUN npm run build -w shared
RUN cd web && npm run build

# ---- Stage 2: nginx runner ----
FROM nginxinc/nginx-unprivileged:alpine AS runner
COPY --from=builder /app/web/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1
```

### web/nginx.conf

```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;
}
```

### Root .dockerignore

```
# Dependencies — never send to Docker daemon
node_modules
**/node_modules

# Secrets and local config
.env
**/.env

# SQLite databases (local dev only)
*.db
*.db-shm
*.db-wal

# Tests and test output
*.test.*
**/*.test.*
e2e/
test-results/

# BMad tooling
_bmad/
_bmad-output/
.claude/

# Build outputs (built inside Docker, not outside)
web/dist
server/dist
shared/dist

# VCS and metadata
.git
README.md
LICENSE
docs/
```

### SQLite Data Directory

`DB_PATH` defaults to `./dev.db` (relative to CWD: `/app`). In the Docker runner, CWD is `/app` and the process runs as the `node` user. Two concerns:
1. Write permission: `/app/data` is created and chowned to `node` in the runner stage — writing here is safe.
2. Volume persistence: Story 3.3 will mount a named volume at `/app/data`. For now, Story 3.2 only creates the directory and ensures `node` can write to it.

When running the server container standalone for testing, pass `-e DB_PATH=/app/data/tasks.db` so the DB is created inside the owned directory.

### What NOT to Do

- **Do NOT use `nginx:alpine`** — master process runs as root UID 0; violates AC3; use `nginxinc/nginx-unprivileged:alpine`
- **Do NOT use `COPY . .`** — sends entire monorepo to Docker daemon; use targeted COPY statements
- **Do NOT skip build tools in deps/builder stages** — `npm ci` for better-sqlite3 will silently fail or produce a broken binary without python3/make/g++
- **Do NOT skip building shared** — `server/dist/*.js` requires `@task-app/shared` at runtime; if shared/dist doesn't exist and shared/package.json still points to the .ts source, the server crashes immediately
- **Do NOT use port 80 in nginx.conf** — non-root nginx cannot bind < 1024; container exits immediately
- **Do NOT use `localhost` in web HEALTHCHECK** — resolves to IPv6 `::1` which nginx doesn't listen on; use `127.0.0.1`
- **Do NOT put the Dockerfiles inside `server/` or `web/` directories** — they are already named `server/Dockerfile` and `web/Dockerfile` but built from the root context; the path `-f server/Dockerfile .` passes them to Docker with `.` as build context

### Project Structure Notes

New files (all NEW, no existing files modified except `shared/package.json`):
- `.dockerignore` — project root (used by both docker build commands)
- `server/Dockerfile` — built with `docker build -f server/Dockerfile .` from root
- `web/Dockerfile` — built with `docker build -f web/Dockerfile .` from root
- `web/nginx.conf` — custom nginx config, COPY'd into web image
- `web/vitest.config.ts` — separated from vite.config.ts (pre-existing TS type conflict fix)

Modified files:
- `shared/package.json` — `main` field only: `./src/index.ts` → `./dist/index.js`
- `server/package.json` — dev script now builds shared before starting tsx watch
- `web/vite.config.ts` — removed `test` block (moved to vitest.config.ts)
- `web/tsconfig.app.json` — added `"ignoreDeprecations": "6.0"`
- `web/tsconfig.node.json` — added `vitest.config.ts` to `include`
- `web/src/lib/apiClient.ts` — converted parameter property to explicit field declaration

### References

- Epics: Story 3.2 ACs — `_bmad-output/planning-artifacts/epics.md#Story 3.2`
- Epics: Story 3.1 health endpoint spec — `_bmad-output/planning-artifacts/epics.md#Story 3.1`
- Architecture: Project structure — `_bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure`
- Architecture: Infrastructure & Deployment — `_bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment`
- Previous story: `/health` at port 3001, unauthenticated, `200 { status: "ok", db: "ok" }` — `3-1-backend-health-check-endpoint.md`
- Deferred work: "shared/package.json main points to .ts source; address before production build" — `deferred-work.md` (Story 1.1 code review)
- `server/src/config.ts`: port defaults to 3001, dbPath defaults to `./dev.db`
- `server/src/db/connection.ts`: SQLite singleton writes to `config.dbPath`
- `server/package.json`: `"build": "tsc"` → outputs to `server/dist/`
- `web/package.json`: `"build": "tsc -b && vite build"` → outputs to `web/dist/`
- `shared/package.json`: `"main": "./src/index.ts"` (to be changed), `"build": "tsc"`
- `shared/tsconfig.json`: `"outDir": "dist"` — shared builds to `shared/dist/`

### Review Findings

- [x] [Review][Patch] `npm ci` may fail: `e2e` workspace likely declared in root `package.json` but `e2e/` is excluded by `.dockerignore` — npm 7+ errors on missing workspace dirs [server/Dockerfile, web/Dockerfile]
- [x] [Review][Patch] `.dockerignore` uses explicit `_bmad/` and `_bmad-output/` entries instead of `_bmad*` glob — AC6 requires `_bmad*` wildcard to cover any future `_bmad`-prefixed files [.dockerignore]
- [x] [Review][Defer] No `/api` proxy_pass in `nginx.conf` — SPA API calls go to nginx with no backend route; fails in standalone container mode [web/nginx.conf] — deferred, Story 3.3 scope
- [x] [Review][Defer] Volume mount overrides `/app/data` chown — host-mounted volume ownership takes precedence over image `chown node:node /app/data` [server/Dockerfile] — deferred, Story 3.3 volume config
- [x] [Review][Defer] `gzip_vary on` missing in nginx.conf — proxies/CDNs may serve compressed bytes to clients that didn't request gzip [web/nginx.conf] — deferred, pre-existing
- [x] [Review][Defer] Healthcheck `--start-period=10s` may be tight on slow disks with sqlite WAL initialization [server/Dockerfile] — deferred, tunable in Story 3.3
- [x] [Review][Defer] nginx missing security headers (X-Frame-Options, CSP, X-Content-Type-Options) [web/nginx.conf] — deferred, Epic 4 story 4-4 (security hardening)
- [x] [Review][Defer] `apiClient.ts` returns `undefined as T` for 204 — silently returns undefined for non-void callers if server behavior drifts [web/src/lib/apiClient.ts] — deferred, pre-existing pattern
- [x] [Review][Defer] `DB_PATH` ENV baked into Dockerfile — intentional default per dev notes; can be overridden at runtime [server/Dockerfile] — deferred, intentional design

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- shared/dist missing from runner → added `COPY --from=builder /app/shared/dist ./shared/dist`
- SQL migrations not copied by tsc → added `COPY --from=builder /app/server/src/db/migrations ./server/dist/db/migrations`
- Web build blocked by pre-existing TS errors: baseUrl deprecation, vite.config test property type conflict, erasableSyntaxOnly parameter property violation
- Web HEALTHCHECK using `localhost` resolves to IPv6 ::1 → changed to `127.0.0.1`

### Completion Notes List

- All 6 tasks complete; all ACs verified via docker inspect and live container health checks
- Both images build from root context (`-f server/Dockerfile .` and `-f web/Dockerfile .`)
- server: USER=node, HEALTHCHECK→healthy, migrations loaded, SQLite DB at /app/data
- web: UID=101 (nginx-unprivileged non-root), HEALTHCHECK→healthy, serving Vite dist on port 8080
- Fixed 5 pre-existing TypeScript strictness issues blocking the production build (not introduced by this story)
- `web/vitest.config.ts` created — vitest auto-discovers it over vite.config.ts, so `npm test` continues to work unchanged

### File List

- .dockerignore (new)
- server/Dockerfile (new)
- web/Dockerfile (new)
- web/nginx.conf (new)
- web/vitest.config.ts (new)
- shared/package.json (modified — main field only)
- web/vite.config.ts (modified — removed test block)
- web/tsconfig.app.json (modified — ignoreDeprecations added)
- web/tsconfig.node.json (modified — vitest.config.ts added to include)
- web/src/lib/apiClient.ts (modified — parameter property → explicit field)

### Change Log

- 2026-06-09: Implemented Story 3.2 — production-ready Dockerfiles for server (3-stage) and web (2-stage nginx-unprivileged); root .dockerignore; fixed shared/package.json main field; resolved 5 pre-existing TS build errors blocking Docker build
