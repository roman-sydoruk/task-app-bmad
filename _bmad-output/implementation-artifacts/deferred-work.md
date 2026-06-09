# Deferred Work

## Deferred from: code review of 1-1-monorepo-scaffold-and-shared-schema (2026-06-09)

- `shared/package.json` "main" points to .ts source, no exports map — dev workflow accepted per story dev notes; address before production build
- `shared/package.json` missing "type" field — module format ambiguous; address when shared package is compiled for production
- No .env loading in server — dotenv not wired; needed before deployment
- No CORS middleware — cross-origin blocked in production; add in a later story (likely Story 3.x)
- `web/tsconfig.app.json` does not extend tsconfig.base.json — Vite scaffold owns this config; evaluate before TypeScript strict enforcement across web workspace
- `web/tailwind.config.ts` has empty theme block — intentional; teal design tokens deferred to Story 1.3
- `web/components.json` references tailwind.config.ts as Tailwind config — shadcn-generated; harmless with v4 plugin but misleading
- `web/src/components/ui/sonner.tsx` depends on next-themes ThemeProvider not set up in Vite app — Toaster not yet used; add ThemeProvider to App.tsx when wiring up toast notifications (Story 1.3+)
- Vite proxy has no error event handler — nice-to-have diagnostic improvement; not blocking

## Deferred from: code review of 1-3-frontend-shell-design-system-task-list-and-states (2026-06-09)

- No response body validation against shared taskSchema — `apiClient.ts` casts `res.json()` to `Task[]` without zod validation; malformed server data renders silently with incorrect display
- E2E webServer may not start Express backend — all current tests mock the API; future non-mocked E2E tests will fail with connection-refused if backend isn't launched

## Deferred from: code review of 1-2-backend-sqlite-persistence-and-rest-api-create-and-read (2026-06-09)

- Migration runner lacks schema_migrations tracking — idempotent today via IF NOT EXISTS but unsafe for future DDL (ALTER TABLE, seeded INSERTs)
- Only first Zod validation issue surfaced to client — harmless for single-field schema today, brittle as schema grows
- No afterAll(closeDb) safety net in test files — vitest worker isolation mitigates concurrent risk
- toDto treats any non-1 integer as `false` — SQLite schema (DEFAULT 0, app-written only) constrains to 0/1 today
- __dirname undefined in ESM — project is CommonJS only; risk materializes if module format changes
- No test for missing migrations directory — migrations dir is repo-managed; low deployment risk

## Deferred from: code review of 1-4-add-task-with-optimistic-updates (2026-06-09)

- No E2E test for AC3/AC4 validation (empty, whitespace, 500-char) — unit tests cover; E2E scope was explicit in story Task 8
- `crypto.randomUUID()` no polyfill for insecure contexts / older WebViews — pre-existing architecture concern
- `request()` success path no `.catch()` on `res.json()` — non-JSON or empty 2xx body throws uncaught rejection; pre-existing in `apiClient.ts`
- No auth/CSRF header on POST mutations — pre-existing architecture decision
- Task row description has no text truncation for very long descriptions — out of scope for this story

## Deferred from: code review of 3-1-backend-health-check-endpoint (2026-06-09)

- `SELECT 1` probe doesn't detect open-but-corrupt DB or WAL issues — spec intentionally defines this minimal liveness check; revisit if deeper DB health signalling is needed
- `console.error` logs raw `err` object including potential stack traces / DB file paths — sanitize or make environment-aware before production hardening story (Epic 4)
- `getDb()` lazy re-opens a closed DB, masking a "service was stopped" signal — architectural consequence of the singleton pattern; address if health-check semantics need tightening
- `runMigrations()` idempotency in test `beforeEach` — pre-existing test infrastructure concern; safe today via `IF NOT EXISTS`; see also deferred item from story 1-2

## Deferred from: code review of 2-2-inline-edit-task-description (2026-06-09)

- Input focus ring uses `ring/50` opacity rather than full `--ring` [ui/input.tsx] — Shadcn's own Input default; would require overriding the component; deferred until design-system audit
- `apiClient.updateTask` sends `id` in the PATCH request body alongside the URL param — Zod strips unknown fields server-side; pre-existing; address if schema tightens to `.strict()`
- `toggleTask` alias name is misleading — used for both `completed` toggle and `description` update mutations; pre-existing cosmetic issue; rename when refactoring hooks

## Deferred from: code review of 3-2-dockerfiles-frontend-and-backend (2026-06-09)

- No `/api` proxy_pass in `web/nginx.conf` — SPA API calls fail when containers run standalone; docker-compose routing covers this in Story 3.3
- Volume mount on `/app/data` overrides image-level `chown node:node` — host volume ownership takes precedence; address with correct volume permissions in Story 3.3
- `gzip_vary on` missing in nginx.conf — compressed responses may be incorrectly served by proxies/CDNs; add when configuring production reverse proxy
- Healthcheck `--start-period=10s` may be tight on slow disks with sqlite WAL initialization — tune in Story 3.3 compose config if containers flap on first start
- nginx security headers absent (X-Frame-Options, CSP, X-Content-Type-Options) — no story 3.2 AC; address in Epic 4 story 4-4 security hardening
- `apiClient.ts` returns `undefined as T` for 204 — pre-existing; safe while `deleteTask` is the only void-typed call
- `DB_PATH` ENV hardcoded in server/Dockerfile — intentional default per dev notes; operators can override with `-e DB_PATH=...` at runtime

## Deferred from: code review of 2-3-delete-task-with-confirmation (2026-06-09)

- `update()` SELECT result uses unsafe cast `as TaskRow | undefined` — pre-existing; safe while schema is stable; revisit before multi-table migrations
- Repo functions prepare SQL statements on every call — pre-existing; no perf issue at current scale; consider module-level prepared statements before load testing
- Validation routes only surface `issues[0].message` — pre-existing; harmless for single-field schemas; revisit if multi-field bodies are added
- `findAll` sort has no index on `(completed, created_at)` — pre-existing; full-table sort acceptable at current scale; add index before performance story (Epic 4)
- `toDto` maps `completed === 1` — brittle if SQLite driver coerces integers to booleans — pre-existing; constrained safe by schema; re-evaluate if ORM/driver changes
- Error toast "check your connection" is inaccurate for server errors (404, 500) — pre-existing pattern shared across all mutation hooks; address in QA epic copy review
- `onError` ctx guard (`if (ctx)`) — standard TanStack Query v5 pattern; ctx is undefined only if onMutate throws; acceptable risk shared with useUpdateTask
- Empty cache path in `onMutate` — `getQueryData` returning undefined results in `previous = []`; on rollback this overwrites any tasks loaded after eviction; edge case shared with useUpdateTask
- Dialog keyboard focus-trap not E2E-validated — Radix/shadcn Dialog provides focus trap by default; validate in accessibility audit story (Epic 4.3)


## Deferred from: code review of 4-1-test-coverage-analysis-and-gap-remediation (2026-06-09)

- PORT boundary tests absent: port 65535 (upper valid), port 1 (lower valid), negative port not tested — `server/src/config.test.ts`; story requires valid/invalid/out-of-range but not full boundary suite; add if PORT validation is ever hardened
- PORT with leading/trailing whitespace silently accepted — `PORT=' 3001 '` passes validation; `parseInt` + `.trim()` comparison allows padded strings; document or restrict if stricter env validation is required
- `taskPatchSchema` — `completed: false` as sole field untested — truthiness trap not exercised; V8 branch coverage already 100%; add for documentation value if schema is later modified
- No CI pipeline file (.github/workflows/) — threshold enforced via `vitest.config.ts` only; any CI runner calling `npm run test:coverage` will gate automatically; create pipeline in a dedicated DevOps story
- Root `npm test` only runs shared workspace — server and web excluded; widen root `test` script in a future housekeeping story
- `TaskList.tsx` `isError` branch (line 10) untested — 90% branch coverage; error state renders nothing to the user; add test when error UI is specified
- `AddTaskForm.tsx` `onError` restore branch (lines 24–25) uncovered — error callback not directly exercised by test; add test when form error handling is reviewed
- `useUpdateTask.ts` sort comparator branch (line 19) unexercised — 92.3% branch coverage (≥ 90% threshold met); one arm of `a.completed ? 1 : -1` not hit; add test for all-active or all-completed task list sort

## Deferred from: code review of 3-3-docker-compose-orchestration (2026-06-09)

- nginx `proxy_pass` prefix coupling — `location /api { proxy_pass http://server:3001; }` forwards full `/api/...` URI; correct today since server routes at `/api/tasks`, but undocumented coupling; document or make explicit with trailing slash + rewrite if server routing changes [`web/nginx.conf:6`]
- nginx `proxy_read_timeout` missing — upstream SQLite block can hang connections up to nginx default 60s; add `proxy_read_timeout` and error_page handlers for 502/504 when adding production hardening [`web/nginx.conf`]
- `web` healthcheck absent from `docker-compose.yml` — AC 4 satisfied via Dockerfile HEALTHCHECK; add explicit `healthcheck:` block to compose file for resilience if Dockerfile changes [`docker-compose.yml`]
- `X-Forwarded-For` spoofable by client — `proxy_add_x_forwarded_for` chains client-supplied header without `real_ip` sanitisation; address in Epic 4 security hardening [`web/nginx.conf:14`]
- WebSocket proxy headers missing — `Upgrade`/`Connection` not forwarded; add if WS support is ever needed [`web/nginx.conf`]
- `server_tokens off` missing — nginx version disclosed in response headers; add in Epic 4 security hardening [`web/nginx.conf`]
- Missing security headers (CSP, X-Frame-Options, X-Content-Type-Options) — add in Epic 4 security hardening story (4-4) [`web/nginx.conf`]
- `gzip_min_length` missing — set to 1000+ to avoid compressing tiny responses; address in nginx production tuning [`web/nginx.conf:18`]
- healthcheck `start_period: 10s` may be tight on slow hosts — tune in compose config if containers flap on first start [`docker-compose.yml:20`]
- `*.test.*` glob in `.dockerignore` overly broad — could exclude legitimate files; narrow to `**/*.spec.*` + `**/*.test.*` pattern [`dockerignore:15`]
- `coverage/` directories not excluded from Docker build context — add `**/coverage/` to `.dockerignore` to avoid bloating build context [`.dockerignore`]
- server/Dockerfile runner stage missing `server/node_modules` copy — add `COPY --from=deps /app/server/node_modules ./server/node_modules` as a safety net against workspace hoisting changes [`server/Dockerfile`]
- `runMigrations()` non-idempotent — re-executes all migrations on every restart; safe today via `IF NOT EXISTS`; see also deferred items from story 1-2 and 3-1 [`server/src/migrate.ts`]

## Deferred from: code review of 4-2-performance-testing-and-optimization (2026-06-09)

## Deferred from: code review of 3-4-environment-config-and-compose-profiles (2026-06-09)

- PORT whitespace-padded value silently accepted — `PORT=' 3001 '` passes validation; already tracked from 4-1 review [`server/src/config.ts:3`]
- DB_PATH directory/writability not validated at startup — config exits on empty/falsy but not on non-existent or unwritable path; failure surfaces at sqlite open time with no clean config-layer message [`server/src/config.ts`]
- AC3: named `test-db` volume persists across runs; clean state requires explicit `docker compose down -v` — documented in dev notes; acceptable for current workflow [`docker-compose.test.yml`]
- Healthcheck HTTP 200 probe doesn't verify DB readiness; `web` starts as soon as server responds on `/health`, not when DB is accessible — revisit if health check semantics need tightening [`docker-compose.yml`]

## Deferred from: code review of 4-5-developer-readme-and-onboarding-guide (2026-06-09)

- Docker `/health` route existence not verifiable from README diff — healthcheck in `docker-compose.yml` targets `/health`; route implemented in story 3-1; verify route is reachable at `http://localhost:4000/health` after `docker compose up` [`docker-compose.yml`]
- `tsx --env-file` silent failure if `.env` is absent — `config.ts` prints `DB_PATH environment variable is required` and exits with no hint to run `cp .env.example .env`; improve error message before production hardening [`server/src/config.ts`]
- `vite preview` + `npm run start -w server` combination fails — `start` script (`node dist/index.js`) has no `--env-file` flag; `DB_PATH` unset causes immediate crash; document or fix `start` script before production deployment [`server/package.json:9`]

## Deferred from: code review of 4-2-performance-testing-and-optimization (2026-06-09)

- TTI `Date.now()` includes full Playwright navigation overhead — may produce false flakes on loaded CI, not a logic error [`e2e/tests/performance.spec.ts:24`]
- AC3: No PerformanceObserver/long-tasks assertion in Playwright — Lighthouse TBT=6ms covers intent at audit level; add if stricter runtime long-task gating is required later [`e2e/tests/performance.spec.ts`]
- Migration runner re-executes all SQL on every startup — pre-existing; all current migrations are idempotent; unsafe for future non-idempotent DDL (ALTER TABLE, seeded INSERTs); see also story 1-2 and 3-1 deferred items [`server/src/db/migrate.ts`]
- AC2: Lighthouse score reproducibility depends on manual out-of-diff steps — score of 96 documented in performance report; no automated CI gate added [`_bmad-output/performance-report.md`]
- AC1: Long-tasks not explicitly flagged by name in report — TBT=6ms implicitly confirms none; could be made explicit with "no long tasks detected" statement [`_bmad-output/performance-report.md`]
- `@task-app/shared` alias points directly to `../shared/src`, bypassing the package `exports` field — pre-existing; risk materialises only if shared package restructures its entry points [`web/vite.config.ts:15`]
- `0002_add_task_sort_index.sql` has no DOWN/rollback statement — pre-existing pattern; migration runner has no rollback infrastructure [`server/src/db/migrations/0002_add_task_sort_index.sql`]

## Deferred from: code review of 4-4-security-review-and-hardening (2026-06-09)

- No rate limiting on any endpoint — pre-existing architectural gap; trivially DoS-able; address in a dedicated hardening story
- No CORS policy — pre-existing; also tracked from story 1-1 review; add `cors()` middleware before production
- Docker CVE scan (docker scout / trivy) not executed — Docker daemon unavailable during implementation; base images pinned to minor versions as mitigation; manual scan required before production deploy [`server/Dockerfile`, `web/Dockerfile`]
- `runMigrations` no idempotency tracking — pre-existing; safe today via `IF NOT EXISTS`; unsafe for future `ALTER TABLE` or seeded INSERTs; also tracked in 1-2, 3-1, 4-2 reviews [`server/src/db/migrate.ts`]
- nginx missing `X-Forwarded-Proto` and `proxy_read_timeout`/`proxy_connect_timeout` — pre-existing; `X-Forwarded-Proto` needed before HTTPS; timeouts prevent hung upstream workers [`web/nginx.conf`]

## Deferred from: code review of 4-3-accessibility-audit-and-wcag-aa-remediation (2026-06-09)

- `handleSave` provides no error feedback on mutation failure — pre-existing from story 2-2; user exits edit mode with stale text and no indication save failed [`web/src/components/TaskRow.tsx:47`]
- `useUpdateTask` `reset()` clears in-flight mutation state on task.id change — pre-existing; unsafe if list reorders while mutation is pending [`web/src/components/TaskRow.tsx:31`]
- `handleBlur` fires while `isPending` is true — pre-existing; enables a duplicate mutation if blur fires during a save in-flight [`web/src/components/TaskRow.tsx:83`]
- `onCheckedChange` on Checkbox not guarded against `isEditing` state — pre-existing; user can toggle completion while a description update is in-flight [`web/src/components/TaskRow.tsx:103`]
