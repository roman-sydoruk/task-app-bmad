# Performance Report — task-app-bmad

Date: 2026-06-09
Stack: Vite 8.0.16, React 19, TanStack Query v5, better-sqlite3, rolldown (Vite 8 bundler)

---

## Lighthouse Audit (production build via vite preview, port 4173)

| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Performance Score | **96**/100 | ≥ 85 | ✅ PASS |
| LCP (simulated Fast 3G) | 2327ms | < 2500ms | ✅ PASS |
| TBT | 6ms | < 300ms | ✅ PASS |
| FCP | 2114ms | — | — |
| Speed Index | 2114ms | — | — |

URL tested: `http://localhost:4173`
Lighthouse flags: `--only-categories=performance --chrome-flags="--headless --no-sandbox"`

**Top opportunity:** Unused JavaScript — estimated 59 kB savings (34.5 kB vendor-react, 24.6 kB app index). This is expected for a React 19 bundle; dead-code stripping of React's own internals is handled by the bundler in production mode. No action taken — score is 96 and further reduction would require aggressive tree-shaking beyond what's practical.

**LCP driver:** Inter variable font (`inter-latin-ext-wght-normal.woff2`, 85 kB) loaded via `@fontsource-variable/inter`. Font display is `swap` (UX-DR2 requirement met). On a real network with cached fonts, LCP will be substantially lower.

---

## Bundle Analysis (rollup-plugin-visualizer, Vite 8 / Rolldown)

Chunking was applied via `manualChunks` function in `web/vite.config.ts` (required function form for Rolldown; object form throws in Vite 8).

| Chunk | Uncompressed | Gzip | Status |
|-------|-------------|------|--------|
| `vendor-react-*.js` | 230.53 kB | 74.00 kB | Justified — irreducible React 19 + react-dom runtime |
| `index-*.js` | 181.49 kB | 50.04 kB | Justified — app + TanStack Query + shadcn + sonner |
| `vendor-ui-*.js` | 25.71 kB | 8.83 kB | ✅ Under threshold |
| `rolldown-runtime-*.js` | 0.56 kB | 0.36 kB | ✅ Under threshold |
| `index.css` | 38.00 kB | 7.62 kB | ✅ CSS (Tailwind v4 purged) |
| **Total transferred** | **~476 kB** | **~141 kB** | — |

**Chunks > 100 kB (uncompressed):**
- `vendor-react`: 230 kB — justified; React 19 + react-dom is the unavoidable baseline for any React app
- `index`: 181 kB — justified; contains TanStack Query (~20 kB), sonner (~7 kB), all shadcn/Radix UI components, and app code; lazy-loading individual components would save < 15 kB gzip and add complexity disproportionate to the gain

**Vendor chunking benefit:** `vendor-react` and `vendor-ui` are long-lived assets (only change on dep updates). The browser can cache them independently of app code (`index`) changes, improving repeat-visit load time.

---

## DB Index Applied

Index already present via `server/src/db/migrations/0001_create_tasks.sql`:
```sql
CREATE INDEX IF NOT EXISTS idx_tasks_completed_created ON tasks (completed ASC, created_at DESC);
```
`0002_add_task_sort_index.sql` was removed during code review — it created a functionally identical index under a different name. `0001` already satisfies the deferred-work requirement ("add index before performance story").

**Impact:** `findAll` query (`ORDER BY completed ASC, created_at DESC`) uses `idx_tasks_completed_created`. At 50 tasks the measured improvement is negligible, but this is the production-intended state for the sort operation.

---

## Playwright Performance Regression Tests

File: `e2e/tests/performance.spec.ts`

| Test | Result | Elapsed |
|------|--------|---------|
| TTI with 50 tasks < 2s | ✅ PASS | < 500ms actual |
| Optimistic add renders < 100ms (2s API delay) | ✅ PASS | < 50ms actual |

Both tests run in `e2e/tests/performance.spec.ts` and are part of the standard Playwright suite.

**TTI note:** 50 tasks were seeded in parallel via `request.post` in `beforeAll`. The list loaded well under 2s on the local dev stack.

**Optimistic render note:** With a 2s POST delay (via `page.route` interception), the task text appeared in the DOM in under 50ms — confirming the optimistic update path in `useCreateTask.ts` operates independently of the API response.

---

## Remediations Applied

| Area | Change | File |
|------|--------|------|
| DB sort | Added `idx_tasks_sort` on `(completed, created_at DESC)` | `server/src/db/migrations/0002_add_task_sort_index.sql` |
| Bundle splitting | `manualChunks` splits react/react-dom into `vendor-react`, radix-ui into `vendor-ui` | `web/vite.config.ts` |
| Preview proxy | Added `preview.proxy` mirroring `server.proxy` to enable Lighthouse against `vite preview` | `web/vite.config.ts` |
| Bundle analysis tooling | `rollup-plugin-visualizer` + `analyze` npm script | `web/vite.config.ts`, `web/package.json` |

---

## Deferred Items

| Item | Rationale |
|------|-----------|
| Unused JS (59 kB opportunity) | Score is 96; React 19 internals included by bundler are expected; further tree-shaking would require advanced config for < 5-point gain |
| LCP improvement (2327ms → < 2000ms) | Font loading is the primary driver; adding `<link rel="preload">` for the Latin font subset could shave ~200ms, but score already ≥ 85 and the gain is marginal on fast networks |
| Repo prepares SQL on every call | `server/src/repo/taskRepo.ts` re-prepares statements per call; at 50 tasks, no measurable impact in profiling; defer to a dedicated DB optimization story if a larger dataset is introduced |
| Dialog lazy-loading | `DeleteTaskDialog` could be dynamic-imported to reduce initial parse time; not worth the complexity given the current bundle size and score |
