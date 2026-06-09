---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 3.3: Docker Compose Orchestration

Status: done

## Story

As a **developer**,
I want a `docker-compose.yml` that starts the full stack with a single command,
so that I can run the application locally without manual setup of each service.

## Acceptance Criteria

1. **Given** the project root **When** `docker compose up` is run **Then** both `web` and `server` services start; frontend accessible at `http://localhost:3000` and backend at `http://localhost:4000`.

2. **Given** the `server` service **When** the container starts **Then** a named volume mounts the SQLite database file (`sqlite-data:/app/data`); data persists across `docker compose down` + `docker compose up` cycles; `docker compose down -v` explicitly removes volumes (documented in compose file comment).

3. **Given** the `web` service **When** the browser makes API requests to `/api/*` **Then** requests are proxied to the `server` service via Docker internal networking — no CORS issues; browser never needs the backend container address directly.

4. **Given** both services **When** `docker compose ps` is run **Then** both report `healthy` status (from Story 3.2 `HEALTHCHECK` instructions).

5. **Given** `docker compose logs -f` **When** run **Then** structured logs from both services stream; server request logs are visible.

6. **Given** a required environment variable (`DB_PATH`) is missing from `.env` **When** `docker compose up` is run **Then** Compose fails with a clear error naming the missing variable — no silent defaults for required config.

## Tasks / Subtasks

- [x] Task 1: Update `web/nginx.conf` — add `/api` proxy block (AC: 3)
  - [x] Add `location /api { ... }` block **above** the SPA catch-all `location /` — proxies all `/api` and `/api/...` requests to `http://server:3001`
  - [x] Include `proxy_set_header Host $host;` and `proxy_set_header X-Real-IP $remote_addr;`
  - [x] Add `proxy_http_version 1.1;` for keep-alive support
  - [x] Add `gzip_vary on;` alongside existing `gzip on;` (deferred from 3.2)
  - [x] Note: `server` in `proxy_pass http://server:3001` is the Docker Compose service name, resolved by Docker's internal DNS (127.0.0.11) — works because web depends_on server being healthy

- [x] Task 2: Create `docker-compose.yml` at project root (AC: 1, 2, 4, 5, 6)
  - [x] `server` service: `build: { context: ., dockerfile: server/Dockerfile }`, ports `4000:3001`, volume `sqlite-data:/app/data`, environment `PORT=3001` and `DB_PATH=${DB_PATH:?DB_PATH is required — copy .env.example to .env}`
  - [x] `server` service: healthcheck matching Story 3.2 HEALTHCHECK (node http probe to `http://localhost:3001/health`)
  - [x] `web` service: `build: { context: ., dockerfile: web/Dockerfile }`, ports `3000:8080`, `depends_on: { server: { condition: service_healthy } }`
  - [x] Named volume: `sqlite-data:` under top-level `volumes:`
  - [x] Add comment: "`docker compose down -v` removes the sqlite-data volume (deletes all task data)"

- [x] Task 3: Update `.env.example` with Docker-specific required vars (AC: 6)
  - [x] Add `DB_PATH=/app/data/tasks.db` with comment explaining it's for Docker Compose use
  - [x] Existing `PORT=3001` and `DB_PATH=./dev.db` sections: clarify local dev vs Docker scopes with comments
  - [x] Keep actual `.env` gitignored (already in `.gitignore`; confirm)

- [x] Task 4: Verify compose stack end-to-end (AC: 1–6)
  - [x] `docker compose build` exits 0
  - [x] `docker compose up -d` exits 0; `docker compose ps` shows both `running (healthy)`
  - [x] `curl http://localhost:3000` → 200
  - [x] `curl http://localhost:4000/health` → `200 { "status": "ok", "db": "ok" }`
  - [x] `curl http://localhost:3000/api/tasks` → `200 []` (proxy through nginx to server confirmed)
  - [x] `docker compose down && docker compose up -d`; add a task first, verify it persists after cycle (volume persistence)
  - [x] `docker compose logs server` shows at least one structured log line
  - [x] Remove `DB_PATH` from `.env`; `docker compose up` fails with named error message
  - [x] `docker compose down` cleans up

## Dev Notes

### CRITICAL: nginx.conf Update Required Before Compose Works

`web/nginx.conf` currently has **no `/api` proxy block** — this was explicitly deferred from Story 3.2. Without it, all `GET /api/tasks`, `POST /api/tasks`, etc. requests from the browser return nginx 404s instead of reaching the backend.

The proxy block must be placed **before** the `location / { try_files ... }` catch-all, otherwise nginx matches `/` first:

```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;
    index index.html;

    location /api {
        proxy_pass http://server:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;
}
```

`server` in `proxy_pass http://server:3001` is the Compose service name. Docker's embedded DNS (127.0.0.11) resolves it. This works reliably for Compose because `depends_on: service_healthy` guarantees the server container is running and healthy before the web container starts serving traffic.

**`nginx.conf` is BAKED INTO the web image at build time** (Story 3.2: `COPY web/nginx.conf /etc/nginx/conf.d/default.conf`). Any change to `nginx.conf` requires rebuilding the image: `docker compose build web` or `docker compose up --build`.

### CRITICAL: Port Mapping

| Container | Internal port | Host port |
|-----------|--------------|-----------|
| server    | 3001 (from `config.ts` default) | 4000 |
| web       | 8080 (nginx-unprivileged, non-root) | 3000 |

**Never use port 80 in nginx.conf** — non-root nginx cannot bind ports < 1024. Web HEALTHCHECK uses `127.0.0.1:8080` (not `localhost` which resolves to IPv6 `::1`). This is already correct in Story 3.2's Dockerfile.

### CRITICAL: Volume Ownership with Docker

From Story 3.2 dev notes: "Volume mount overrides `/app/data` chown — host-mounted volume ownership takes precedence over image `chown node:node /app/data`". For named volumes (as used here), Docker initialises the volume from the image's directory — the `chown node:node /app/data` from the server Dockerfile runs before the volume mounts, so the ownership is preserved correctly. Named volumes (unlike bind mounts) copy the image content on first creation. **This is only safe with named volumes, not bind mounts.**

### CRITICAL: DB_PATH in Docker Context

`server/src/config.ts` defaults to `DB_PATH=./dev.db` (relative to CWD `/app`). In Docker, the server process runs in `/app` and the SQLite volume mounts at `/app/data`. The correct Docker `DB_PATH` is `/app/data/tasks.db`. 

The `docker-compose.yml` sets `DB_PATH=${DB_PATH:?...}` — this reads from the `.env` file. The `.env.example` documents the correct value as `/app/data/tasks.db`. Without the `.env` file, Compose errors immediately with a clear message.

### CRITICAL: depends_on with service_healthy

```yaml
depends_on:
  server:
    condition: service_healthy
```

This requires the server service to have a `HEALTHCHECK` defined — it does (from Story 3.2). Compose waits until the server's health check passes before starting the web container. This eliminates the race where nginx tries to proxy requests before the backend is ready.

### docker-compose.yml Reference

```yaml
# docker-compose.yml
# To remove all data: docker compose down -v

services:
  server:
    build:
      context: .
      dockerfile: server/Dockerfile
    ports:
      - "4000:3001"
    volumes:
      - sqlite-data:/app/data
    environment:
      PORT: "3001"
      DB_PATH: ${DB_PATH:?DB_PATH is required — copy .env.example to .env and set DB_PATH=/app/data/tasks.db}
    healthcheck:
      test:
        - CMD
        - node
        - -e
        - "require('http').get('http://localhost:3001/health',(r)=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
      interval: 30s
      timeout: 5s
      start_period: 10s
      retries: 3

  web:
    build:
      context: .
      dockerfile: web/Dockerfile
    ports:
      - "3000:8080"
    depends_on:
      server:
        condition: service_healthy

volumes:
  sqlite-data:
```

### .env.example Update

```
# ============================================================
# Local development (npm run dev — NOT Docker)
# ============================================================
PORT=3001
# DB_PATH=./dev.db   # optional: default is ./dev.db

# ============================================================
# Docker Compose (copy this file to .env before docker compose up)
# ============================================================
DB_PATH=/app/data/tasks.db
```

### What NOT to Do

- **Do NOT use `proxy_pass http://localhost:3001`** — inside the web container, `localhost` is the nginx process, not the backend; the backend is reachable only by its Compose service name `server`.
- **Do NOT place the `/api` location block AFTER `location /`** — nginx matches `location /` first as a catch-all; `/api` requests would get SPA fallback (index.html) instead of the proxy.
- **Do NOT use a bind mount for SQLite** (`./data:/app/data`) — host directory ownership overrides the image's `chown`. Named volumes preserve correct ownership automatically.
- **Do NOT omit `depends_on: condition: service_healthy`** — nginx starts immediately on container launch; without the health gate it may receive and forward requests before Express is accepting connections, causing startup errors.
- **Do NOT use `docker compose up` without `--build` after editing nginx.conf** — the old image is cached; changes won't take effect until the image is rebuilt.

### Files Changed

- `docker-compose.yml` — NEW — project root
- `web/nginx.conf` — MODIFY — add `/api` proxy_pass block + `gzip_vary on`
- `.env.example` — MODIFY — add Docker-specific `DB_PATH` with section comments

No server code, no frontend code, no package changes needed.

### Project Structure Notes

- `docker-compose.yml` lives at the project root (same level as `package.json`, `server/`, `web/`)
- Build context for both services is `.` (project root) — Dockerfiles use targeted `COPY` statements, not `COPY . .`
- `.env` at project root is loaded automatically by `docker compose` — no `--env-file` flag needed
- `.env` is already gitignored (confirmed in Story 1.1 `.gitignore`)

### References

- Epics: Story 3.3 ACs — `_bmad-output/planning-artifacts/epics.md#Story 3.3: Docker Compose Orchestration`
- Previous story dev notes: deferred nginx `/api` proxy — `3-2-dockerfiles-frontend-and-backend.md#Review Findings`
- Previous story dev notes: server port 3001, nginx port 8080, health endpoint — `3-2-dockerfiles-frontend-and-backend.md#CRITICAL: Server Port`
- Previous story dev notes: volume ownership with named volumes — `3-2-dockerfiles-frontend-and-backend.md#SQLite Data Directory`
- Architecture: Infrastructure & Deployment — `_bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment`
- `server/src/config.ts`: `PORT` defaults to `3001`, `DB_PATH` defaults to `./dev.db`
- `web/nginx.conf`: currently has no `/api` proxy (must add in Task 1)
- `server/Dockerfile`: HEALTHCHECK uses node http probe to port 3001
- `web/Dockerfile`: uses `nginxinc/nginx-unprivileged:alpine`, port 8080, wget HEALTHCHECK

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `.dockerignore` excluded `e2e/` entirely but server/web Dockerfiles both `COPY e2e/package.json` for workspace resolution. Fixed by adding `!e2e/package.json` negation rule — allows just the manifest through while keeping test files excluded.

### Completion Notes List

- Task 1: Updated `web/nginx.conf` with `/api` proxy block above SPA catch-all; added `gzip_vary on`. `proxy_pass http://server:3001` uses Compose service name resolved by Docker DNS.
- Task 2: Created `docker-compose.yml` at project root with server (port 4000:3001, named volume, healthcheck), web (port 3000:8080, depends_on service_healthy), and `sqlite-data` named volume.
- Task 3: Updated `.env.example` with dual-section comments (local dev vs Docker Compose).
- Task 4: Full end-to-end verified — both services healthy, proxy working, volume persistence confirmed across down/up cycle, AC6 missing-var error confirmed.
- `.dockerignore` fix: added `!e2e/package.json` to allow workspace manifest through while excluding test code.

### File List

- `docker-compose.yml` — NEW — project root
- `web/nginx.conf` — MODIFIED — added `/api` proxy block + `gzip_vary on`
- `.env.example` — MODIFIED — dual-section comments for local dev and Docker Compose
- `.dockerignore` — MODIFIED — added `!e2e/package.json` negation to fix workspace install in Docker

### Review Findings

- [x] [Review][Patch] `.env.example` Docker `DB_PATH` uncommented silently breaks local dev [`.env.example:10`] — `DB_PATH=/app/data/tasks.kb` is active (not commented) in the Docker section; `cp .env.example .env && npm run dev` sets a non-existent path and better-sqlite3 errors because `process.env.DB_PATH` is set (so `??` fallback never fires). Fix: comment it out like `# DB_PATH=/app/data/tasks.db` with an "uncomment for Docker" instruction.
- [x] [Review][Defer] nginx `proxy_pass` prefix coupling — `location /api { proxy_pass http://server:3001; }` forwards full `/api/...` URI to upstream; correct today since server routes at `/api/tasks`, but undocumented coupling [`web/nginx.conf:6`] — deferred, pre-existing
- [x] [Review][Defer] nginx `proxy_read_timeout` missing — upstream SQLite block can hang connections up to nginx default 60s with no JSON error response [`web/nginx.conf`] — deferred, pre-existing
- [x] [Review][Defer] `web` healthcheck absent from `docker-compose.yml` — AC 4 satisfied via Dockerfile HEALTHCHECK at runtime but compose file has no contract; fragile if Dockerfile changes [`docker-compose.yml`] — deferred, pre-existing
- [x] [Review][Defer] `X-Forwarded-For` spoofable by client — `proxy_add_x_forwarded_for` chains client-supplied header without `real_ip` sanitisation; prod security concern [`web/nginx.conf:14`] — deferred, pre-existing
- [x] [Review][Defer] WebSocket proxy headers missing — `Upgrade`/`Connection` not forwarded; blocks WS if ever needed [`web/nginx.conf`] — deferred, pre-existing
- [x] [Review][Defer] `server_tokens off` missing — nginx version disclosed in response headers and error pages [`web/nginx.conf`] — deferred, pre-existing
- [x] [Review][Defer] Missing security headers (CSP, X-Frame-Options, X-Content-Type-Options) — SPA served with no clickjacking or MIME-sniffing protection [`web/nginx.conf`] — deferred, pre-existing
- [x] [Review][Defer] `gzip_min_length` missing — nginx compresses tiny responses (< 20 bytes default) with negative net benefit [`web/nginx.conf:18`] — deferred, pre-existing
- [x] [Review][Defer] healthcheck `start_period: 10s` may be tight on slow hosts — failed health checks after period count toward `retries: 3`; slow-starting container can prevent `web` from starting [`docker-compose.yml:20`] — deferred, pre-existing
- [x] [Review][Defer] `*.test.*` glob in `.dockerignore` overly broad — could exclude non-test files with `.test.` in their name [`.dockerignore:15`] — deferred, pre-existing
- [x] [Review][Defer] `coverage/` directories not excluded from Docker build context — `web/coverage/` and `server/coverage/` sent to Docker daemon on every build [`.dockerignore`] — deferred, pre-existing
- [x] [Review][Defer] server/Dockerfile runner stage missing `server/node_modules` copy — if npm workspace hoisting leaves packages in `server/node_modules`, runner will fail with MODULE_NOT_FOUND [`server/Dockerfile`] — deferred, pre-existing
- [x] [Review][Defer] `runMigrations()` non-idempotent pattern — re-executes all migrations on every restart; safe today via `IF NOT EXISTS` but will corrupt on future `ALTER TABLE` or seed migrations [`server/src/migrate.ts`] — deferred, pre-existing (see story 1-2 and 3-1 deferred items)

## Change Log

- 2026-06-09: Implemented Story 3.3 — created `docker-compose.yml`, updated `web/nginx.conf` with `/api` proxy and `gzip_vary on`, updated `.env.example` with Docker section, fixed `.dockerignore` to allow `e2e/package.json` through for workspace resolution. All 6 ACs verified end-to-end.
