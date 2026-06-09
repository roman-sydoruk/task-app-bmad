---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 4.1: Test Coverage Analysis & Gap Remediation

Status: done

## Story

As a **developer**,
I want to measure and improve test coverage across the codebase,
so that at least 70% of meaningful code paths are verified by automated tests, with no critical paths untested.

## Acceptance Criteria

**AC1** — Coverage reporting configured:
- Given Vitest is configured with `@vitest/coverage-v8`
- When `npm run test:coverage` is run at the root
- Then a coverage report is generated showing per-file line/branch/function coverage; human-readable text summary + machine-readable lcov/json

**AC2** — Thresholds met:
- Given the coverage report
- When reviewed
- Then overall meaningful coverage ≥ 70%; critical paths (taskRepo CRUD, error envelope, optimistic mutation lifecycle, Zod schema validation) ≥ 90%

**AC3** — Gaps closed:
- Given AI-assisted gap analysis
- When gaps below threshold are identified
- Then missing tests are written; trivial lines (type defs, re-exports, barrel files) excluded via coverage config

**AC4** — CI gate enforced:
- Given CI runs `npm run test:coverage`
- Then the pipeline fails if overall coverage drops below 70%; threshold is in config, not advisory

## Tasks / Subtasks

- [x] Task 1: Install `@vitest/coverage-v8` and wire coverage scripts (AC1, AC4)
  - [x] 1.1 Add `@vitest/coverage-v8` to devDependencies in `web/package.json`, `server/package.json`, `shared/package.json`
  - [x] 1.2 Add `test:coverage` script to each workspace package.json: `vitest run --coverage`
  - [x] 1.3 Add root-level `test:coverage` script that runs coverage in all three workspaces: `npm run test:coverage -w shared && npm run test:coverage -w server && npm run test:coverage -w web`

- [x] Task 2: Configure coverage thresholds and exclusions (AC1, AC2, AC4)
  - [x] 2.1 Add `coverage` block to `web/vitest.config.ts` under `test` — provider `v8`, reporter `['text', 'json', 'lcov']`, thresholds `lines/branches/functions/statements: 70`, exclude shadcn ui components, entry points, and config files (note: coverage added to `web/vitest.config.ts` since that is the active test config; also added path alias fix for `@/` imports)
  - [x] 2.2 Add `coverage` block to `server/vitest.config.ts` — provider `v8`, reporter `['text', 'json', 'lcov']`, thresholds `lines/branches/functions/statements: 70`, exclude `src/index.ts`
  - [x] 2.3 Add `coverage` block to `shared/vitest.config.ts` (create if missing) — provider `v8`, reporter `['text', 'json', 'lcov']`, thresholds `lines/branches/functions/statements: 70`, exclude `src/index.ts`

- [x] Task 3: Run coverage baseline and identify gaps (AC2, AC3)
  - [x] 3.1 Run `npm run test:coverage` in each workspace; record per-file coverage numbers
  - [x] 3.2 Identify files below threshold; document in task notes

- [x] Task 4: Write missing tests to close coverage gaps (AC2, AC3)
  - [x] 4.1 Write `server/src/config.test.ts` — test PORT validation: valid port, invalid string, out-of-range port, missing env var falls back to 3001; DB_PATH fallback to `./dev.db`
  - [x] 4.2 Write `web/src/App.test.tsx` — basic render test: QueryClientProvider present, Toaster present, App renders without crashing
  - [x] 4.3 Enhance any existing test files where critical-path branches are under-covered (onMutate/onError/onSettled branches in all three hooks must be ≥ 90%)

- [x] Task 5: Validate thresholds pass (AC2, AC4)
  - [x] 5.1 Run `npm run test:coverage` root script and confirm all workspaces exit 0 with thresholds met
  - [x] 5.2 Verify `taskRepo.ts`, `shared/src/task.ts`, `useCreateTask.ts`, `useUpdateTask.ts`, `useDeleteTask.ts` each report ≥ 90% in their respective summaries

### Review Findings

> Senior Developer Review (AI) — 2026-06-09 | Outcome: Approve | 0 patch, 8 deferred, 16 dismissed

- [x] [Review][Defer] PORT boundary edge cases: port 65535 (upper valid), port 1 (lower valid), negative port not explicitly tested [server/src/config.test.ts] — deferred, quality improvement; story spec requires valid/invalid/out-of-range, not full boundary suite
- [x] [Review][Defer] PORT with leading/trailing whitespace silently accepted — undocumented behavior [server/src/config.ts] — deferred, not a story requirement; `parseInt` + `.trim()` comparison allows padded strings
- [x] [Review][Defer] `taskPatchSchema` — `completed: false` as sole field not tested (truthiness trap not exercised) [shared/src/task.test.ts] — deferred, 100% V8 branch coverage already achieved; quality improvement only
- [x] [Review][Defer] No CI pipeline file (.github/workflows/) — threshold enforced via config only, no runner to invoke it — deferred, acknowledged in story Dev Notes; any future CI that runs `test:coverage` will gate automatically
- [x] [Review][Defer] Root `test` script only runs shared workspace — server and web excluded from plain `npm test` — deferred, pre-existing, out of scope for this story
- [x] [Review][Defer] `TaskList.tsx` `isError` branch (line 10) untested — TaskList 90% branch coverage [web/src/components/TaskList.test.tsx] — deferred, not a critical path per spec; overall threshold met
- [x] [Review][Defer] `AddTaskForm.tsx` `onError` restore branch (lines 24–25) uncovered [web/src/components/AddTaskForm.tsx:24] — deferred, not a critical path per spec; overall threshold met
- [x] [Review][Defer] `useUpdateTask.ts` sort comparator branch (line 19) unexercised — 92.3% branches [web/src/hooks/useUpdateTask.ts:19] — deferred, 92.3% ≥ 90% threshold; above requirement

## Dev Notes

### What Already Exists (do NOT recreate)

All specified unit tests from Epics 1–3 are already written and co-located. The following are **present and passing**:

| File | Lines | Status |
|------|-------|--------|
| `server/src/repo/taskRepo.test.ts` | 125 | ✅ exists |
| `server/src/middleware/errorHandler.test.ts` | 33 | ✅ exists |
| `server/src/routes/health.routes.test.ts` | 40 | ✅ exists |
| `server/src/routes/tasks.routes.test.ts` | 210 | ✅ exists |
| `shared/src/task.test.ts` | 67 | ✅ exists |
| `web/src/lib/apiClient.test.ts` | 42 | ✅ exists |
| `web/src/hooks/useCreateTask.test.tsx` | 150 | ✅ exists |
| `web/src/hooks/useUpdateTask.test.tsx` | 143 | ✅ exists |
| `web/src/hooks/useDeleteTask.test.tsx` | 78 | ✅ exists |
| `web/src/hooks/useTasks.test.tsx` | 40 | ✅ exists |
| `web/src/components/AddTaskForm.test.tsx` | 71 | ✅ exists |
| `web/src/components/DeleteTaskDialog.test.tsx` | 85 | ✅ exists |
| `web/src/components/TaskList.test.tsx` | 51 | ✅ exists |
| `web/src/components/TaskRow.test.tsx` | 267 | ✅ exists |
| `web/src/components/states/EmptyState.test.tsx` | 9 | ✅ exists |
| `web/src/components/states/ListSkeleton.test.tsx` | 15 | ✅ exists |

### Files Missing Tests (need to write)

**`server/src/config.ts`** — PORT validation logic has `process.exit(1)` calls. To test:
- Use `vi.spyOn(process, 'exit').mockImplementation(() => { throw new Error('process.exit') })` in `beforeEach`
- Then call the module with `vi.resetModules()` + dynamic `import()` with env overrides
- Test: valid port passes, non-numeric string triggers exit, port 0 triggers exit, port 99999 triggers exit, missing PORT env falls back to 3001, missing DB_PATH falls back to `./dev.db`

```typescript
// server/src/config.test.ts pattern
beforeEach(() => {
  vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${code})`)
  })
  vi.resetModules()
  delete process.env.PORT
  delete process.env.DB_PATH
})

it('accepts valid port', async () => {
  process.env.PORT = '4000'
  const { config } = await import('./config')
  expect(config.port).toBe(4000)
})

it('exits on non-integer PORT', async () => {
  process.env.PORT = 'abc'
  await expect(import('./config')).rejects.toThrow('process.exit(1)')
})
```

**`web/src/App.test.tsx`** — Minimal render test (keeps coverage on the entry component):
```typescript
// web/src/App.test.tsx
import { render, screen } from '@testing-library/react'
import App from './App'

it('renders without crashing', () => {
  render(<App />)
  // The component tree mounts; Toaster and QueryClientProvider are internal
  // Just assert the DOM renders something (no thrown errors)
  expect(document.body).toBeTruthy()
})
```

Note: `App.tsx` wraps `QueryClientProvider` + `TaskList` + `Toaster`. The test must NOT import `queryClient` from `queryClient.ts` — it uses its own internal client. Mock `apiClient.getTasks` if the component makes a real fetch on mount.

### Coverage Config — Exact Shapes

**`web/vite.config.ts`** — add under `test`:
```typescript
coverage: {
  provider: 'v8',
  reporter: ['text', 'json', 'lcov'],
  reportsDirectory: './coverage',
  thresholds: {
    lines: 70,
    branches: 70,
    functions: 70,
    statements: 70,
  },
  exclude: [
    'src/components/ui/**',   // shadcn-generated, not authored
    'src/main.tsx',           // entry point
    'src/lib/queryClient.ts', // trivial setup
    'src/lib/utils.ts',       // shadcn cn() utility
    'tailwind.config.ts',
    'vite.config.ts',
    '**/*.test.{ts,tsx}',
    '**/*.d.ts',
  ],
},
```

**`server/vitest.config.ts`** — add under `test`:
```typescript
coverage: {
  provider: 'v8',
  reporter: ['text', 'json', 'lcov'],
  reportsDirectory: './coverage',
  thresholds: {
    lines: 70,
    branches: 70,
    functions: 70,
    statements: 70,
  },
  exclude: [
    'src/index.ts',      // server entry point
    '**/*.test.ts',
    '**/*.d.ts',
  ],
},
```

**`shared/vitest.config.ts`** — create this file (currently does not exist):
```typescript
import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'lcov'],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 70,
        branches: 70,
        functions: 70,
        statements: 70,
      },
      exclude: [
        'src/index.ts',  // barrel re-export only
        '**/*.test.ts',
        '**/*.d.ts',
      ],
    },
  },
})
```

### Source File Reference

- `server/src/config.ts` — PORT validation + DB_PATH config export; `process.exit(1)` on bad port
- `server/src/repo/taskRepo.ts` — `insert`, `findAll`, `remove`, `update`; `toDto` maps `completed===1`→boolean
- `server/src/errors.ts` — `ValidationError`, `NotFoundError` (tested implicitly via errorHandler)
- `server/src/db/connection.ts` — singleton `getDb()`, `closeDb()`; exclude from threshold (integration-only)
- `server/src/db/migrate.ts` — `runMigrations()`; exclude from threshold (file-system dependent)
- `web/src/hooks/useUpdateTask.ts` — `onMutate` flips + re-sorts cache, `onError` restores snapshot, `onSettled` invalidates
- `web/src/hooks/useCreateTask.ts` — `onMutate` prepends temp task with `crypto.randomUUID()`, `onError` filters by `ctx.tempId`
- `web/src/hooks/useDeleteTask.ts` — `onMutate` filters out deleted task, `onError` restores snapshot
- `web/src/App.tsx` — renders `QueryClientProvider` (internal client), `TaskList`, `Toaster`

### Package Script Changes

Root `package.json` — add:
```json
"test:coverage": "npm run test:coverage -w shared && npm run test:coverage -w server && npm run test:coverage -w web"
```

`server/package.json` — add:
```json
"test:coverage": "vitest run --coverage"
```

`web/package.json` — add:
```json
"test:coverage": "vitest run --coverage"
```

`shared/package.json` — add:
```json
"test:coverage": "vitest run --coverage"
```

### Install Commands

```bash
npm install --save-dev @vitest/coverage-v8 -w server
npm install --save-dev @vitest/coverage-v8 -w web
npm install --save-dev @vitest/coverage-v8 -w shared
```

### Critical Path Coverage Targets (must reach ≥ 90%)

| File | Why Critical |
|------|-------------|
| `server/src/repo/taskRepo.ts` | All CRUD ops + DTO mapping — AR4, AR8 |
| `shared/src/task.ts` | Zod schema: empty, whitespace, length validation — AR3 |
| `web/src/hooks/useCreateTask.ts` | Optimistic add lifecycle — AR10 |
| `web/src/hooks/useUpdateTask.ts` | Optimistic toggle/edit lifecycle — AR10 |
| `web/src/hooks/useDeleteTask.ts` | Optimistic delete lifecycle — AR10 |
| `server/src/middleware/errorHandler.ts` | Error envelope shape — AR7 |

### Deferred Work Context (relevant to this story)

From `deferred-work.md`:
- `server/src/config.ts` has no test — this story adds `config.test.ts`
- `findAll` sort has no index on `(completed, created_at)` — out of scope for this story (Epic 4.2)
- `toDto` maps `completed === 1` — brittle cast; acknowledged as safe under current schema
- E2E webServer may not start Express backend — coverage stories test unit/integration, not E2E

### Project Structure Notes

All new/modified files follow existing co-location convention (`*.test.ts(x)` next to the unit under test).

The `shared` package currently has no `vitest.config.ts` — it relies on Vitest's auto-discovery. Create the config to add coverage settings.

No CI yaml exists in the repo yet (`.github/workflows/` is absent). The threshold enforcement is in the Vitest config itself, so any future CI that runs `npm run test:coverage` will automatically gate.

### References

- Story ACs: `_bmad-output/planning-artifacts/epics.md#Story-4.1`
- AR3, AR4, AR7, AR8, AR10, AR12: `_bmad-output/planning-artifacts/epics.md#Additional-Requirements`
- Coverage provider docs: `@vitest/coverage-v8` (Vitest 2.x)
- Existing vitest configs: `web/vite.config.ts#test`, `server/vitest.config.ts`

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `web/vitest.config.ts` was missing `resolve.alias` for `@/` and `@task-app/shared` — pre-existing issue causing 9/11 web test files to fail. Fixed by adding `resolve.alias` block mirroring `web/vite.config.ts`. The story spec referenced `web/vite.config.ts` for coverage config but the active test config is `web/vitest.config.ts`; coverage was added there instead.
- `web/src/components/TaskList.test.tsx` mock for `useUpdateTask` was missing `reset: vi.fn()` — pre-existing failure since `TaskRow.tsx` calls `reset()` on mount. Fixed mock.
- `@vitest/coverage-v8@*` resolved to v4.1.8 which requires vitest v4; pinned to `@vitest/coverage-v8@2.1.9` to match the installed vitest version.

### Completion Notes List

- Installed `@vitest/coverage-v8@2.1.9` in all three workspaces; added `test:coverage` scripts to all package.json files and root.
- Created `shared/vitest.config.ts` with node environment + v8 coverage + thresholds + include/exclude.
- Updated `server/vitest.config.ts` and `web/vitest.config.ts` with coverage blocks and `include` patterns to prevent config files from polluting coverage reports.
- Added path alias fix (`@/`, `@task-app/shared`) to `web/vitest.config.ts` which also resolved 9 pre-existing failing tests.
- Wrote `server/src/config.test.ts` (8 tests) — covers all PORT validation branches: default fallback, valid port, non-numeric, 0, >65535, float, and DB_PATH fallback.
- Wrote `web/src/App.test.tsx` (2 tests) — raises App.tsx from 0% to 100% coverage.
- Extended `shared/src/task.test.ts` with 5 `taskPatchSchema` tests — raises function coverage from 0% to 100%.
- Extended `web/src/hooks/useDeleteTask.test.tsx` with 1 test for empty-cache path — raises branch coverage to 100%.
- Final results: shared 100%/100%/100%/100%, server 100%/100%/100%/100%, web 97.79%/92.72%/91.48%/97.79%; all critical paths ≥ 90%.
- All 133 tests pass across three workspaces (14 shared + 53 server + 66 web).

### File List

package.json
server/package.json
server/src/config.test.ts
server/vitest.config.ts
shared/package.json
shared/src/task.test.ts
shared/vitest.config.ts
web/package.json
web/src/App.test.tsx
web/src/components/TaskList.test.tsx
web/src/hooks/useDeleteTask.test.tsx
web/vitest.config.ts

### Change Log

- 2026-06-09: Installed @vitest/coverage-v8@2.1.9 in all workspaces; added test:coverage scripts; configured v8 coverage with thresholds and exclusions; wrote config.test.ts, App.test.tsx; extended task.test.ts and useDeleteTask.test.tsx; fixed pre-existing alias and mock issues; all thresholds met.
