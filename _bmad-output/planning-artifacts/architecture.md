---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
lastStep: 8
status: 'complete'
completedAt: '2026-06-08'
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-task-app-bmad-2026-06-08/prd.md
  - _bmad-output/planning-artifacts/prds/prd-task-app-bmad-2026-06-08/addendum.md
  - _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md
workflowType: 'architecture'
project_name: 'task-app-bmad'
user_name: 'Romansydoruk'
date: '2026-06-08'
constraints:
  - 'Testing: Jest or Vitest for unit tests, Playwright for E2E. Test commands wired into package.json.'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**
11 FRs across four categories. The functional core is single-entity CRUD over a
`tasks` resource:
- Task Management (FR1–FR5): create, view, complete/reopen, edit (inline), delete.
- Task Data Model (FR6): description, completion status, creation timestamp,
  stable unique ID.
- Backend API & Persistence (FR7–FR8): resource-oriented CRUD API as the single
  source of truth; durable persistence across refreshes/sessions.
- Interface & Feedback States (FR9–FR11): instant feedback, responsive layout,
  empty/loading/error states.

Architecturally these collapse to: one REST resource, one persistence table, one
SPA screen — with the interaction richness concentrated in the feedback states.

**Non-Functional Requirements:**
- NFR1 Performance — "feels instant" → drives optimistic updates on the client.
- NFR2 Reliability — graceful failure on both tiers; no data corruption → drives
  rollback semantics, transactional writes, and input validation.
- NFR3 Simplicity/Maintainability — boring, low-ops stack; no needless complexity.
- NFR4 Extensibility — must not preclude later auth/multi-user → resource-oriented
  API, user_id-ready schema, explicit migrations, no global-list assumptions in
  the frontend data layer.

**Scale & Complexity:**
A deliberately small full-stack app. Complexity is low overall, with a single
medium-difficulty concern: correct optimistic-update + rollback behavior under
network failure (UX KF-2).

- Primary domain: Full-stack web (React SPA + Node/Express REST API + SQLite)
- Complexity level: Low (one medium spike: optimistic state reconciliation)
- Estimated architectural components: ~5 (SPA shell, task data/state layer,
  REST API, persistence/migrations, shared validation)

### Technical Constraints & Dependencies

- Stack starting point (PRD addendum): React + Vite (frontend), Node.js + Express
  (backend), SQLite (persistence). Architecture step may refine.
- UI system (UX): shadcn/ui on Tailwind CSS, teal palette, light-mode-first.
- Testing (user constraint): Jest or Vitest for unit tests, Playwright for E2E;
  test commands wired into package.json.
- Single responsive web app, no native mobile, no client-side routing in v1.

### Cross-Cutting Concerns Identified

- Optimistic updates & rollback — client applies changes immediately, reconciles
  with the API, rolls back + toasts on failure (UX State Patterns / KF-2).
- Validation — non-empty/whitespace rejection (FR1) and a to-be-decided max
  description length, enforced consistently on client and server.
- Error handling — graceful, non-corrupting failure on both tiers (NFR2).
- Persistence & migrations — explicit schema migrations rather than ad-hoc table
  creation (extensibility for future user_id).
- Testing strategy — unit (Jest/Vitest) + E2E (Playwright) spanning both tiers.

### Deferred Decisions (to resolve during architecture)

- Maximum task-description length and exact validation rules (PRD open question).

## Starter Template Evaluation

### Primary Technology Domain

Full-stack web: a React SPA frontend + a Node/Express REST API over SQLite. Two
distinct scaffolding decisions rather than one monolithic starter.

### Starter Options Considered

- **Frontend — create-vite (`react-ts`)** *(selected)*: official Vite scaffold,
  currently on Vite 7. Minimal, unopinionated, TypeScript-ready. Pairs natively
  with Vitest (same Vite config) and with the shadcn/ui Vite template.
- **Frontend — Next.js**: rejected. SSR/routing/server-components are unused weight
  for a single-screen, no-routing SPA (NFR3). Vite's faster, leaner here.
- **Full-stack — T3 / RedwoodJS / Blitz**: rejected. Bundle Prisma, tRPC, auth,
  and conventions far beyond an 11-FR single-entity CRUD app; works against the
  simplicity/maintainability NFR.
- **Backend — NestJS starter**: rejected. DI/decorator framework overhead is
  disproportionate to five endpoints. A plain Express app is more legible.
- **Backend — hand-rolled Express + better-sqlite3** *(selected)*: no scaffold;
  a ~few-file project. Smallest possible surface that satisfies FR7/FR8 and keeps
  the API resource-oriented for future auth (NFR4).
- **UI layer — shadcn/ui CLI v4**: layered onto the Vite frontend. Provides the
  exact component set the UX spec enumerates (Button, Input/Form, Checkbox, Card,
  Dialog, Skeleton, Sonner) on Tailwind v4, copy-in (not a dependency) so it stays
  fully editable.

### Selected Starter: create-vite (react-ts) + shadcn/ui CLI, with a hand-rolled Express/SQLite backend

**Rationale for Selection:**
Matches the documented stack (PRD addendum) and UI system (UX spec) with the least
ceremony. Vite gives instant HMR and a build pipeline; shadcn supplies the design
system as editable source; the backend stays small enough to read in one sitting.
Honors NFR3 (simplicity) while leaving NFR4 (extensibility) intact — nothing here
blocks adding auth or a user_id column later.

**Initialization Commands:**

```bash
# Frontend (Vite 7 + React + TypeScript)
npm create vite@latest web -- --template react-ts

# UI system: Tailwind v4 + shadcn/ui (run inside web/)
#   add @tailwindcss/vite plugin + path aliases first, then:
npx shadcn@latest init
npx shadcn@latest add button input form checkbox card dialog skeleton sonner

# Backend (hand-rolled, no scaffold)
#   express + better-sqlite3 + zod (shared validation), tsx for dev
```

**Architectural Decisions Provided by Starter:**

**Language & Runtime:** TypeScript end-to-end (frontend via react-ts template;
backend authored in TS, run with tsx/compiled). Node.js runtime.

**Styling Solution:** Tailwind CSS v4 via `@tailwindcss/vite`; shadcn/ui tokens
mapped to the teal palette from DESIGN.md (light-mode-first).

**Build Tooling:** Vite 7 (frontend bundling, HMR, `dev`/`build`/`preview`).
Backend built/run via tsx (dev) and tsc (prod) — to be confirmed in decisions.

**Testing Framework:** Vitest for unit tests (shares Vite config, zero extra
toolchain) — recommended over Jest for this stack; Playwright for E2E. All wired
into package.json scripts. (Final unit-runner choice made in the decisions step.)

**Code Organization:** Two packages — `web/` (SPA) and `server/` (API) — under one
repo. Monorepo layout (single repo vs. workspace tooling) decided in next step.

**Development Experience:** Vite HMR; tsx watch on the backend; shadcn components
as editable in-repo source rather than an opaque dependency.

**Note:** Project initialization using these commands should be the first
implementation story.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions (Block Implementation):**
- Persistence: SQLite via better-sqlite3 (synchronous, single-file, zero server).
- Frontend data/state layer: TanStack Query v5 (server-state, optimistic + rollback).
- Shared validation: Zod schemas in a shared workspace package, used by both tiers.
- Repo layout: npm workspaces monorepo (web / server / shared).

**Important Decisions (Shape Architecture):**
- Unit test runner: Vitest 4.1.x (frontend + backend).
- E2E: Playwright (per constraint).
- API style: REST, resource-oriented around /tasks.
- Max description length: 500 chars (Zod-enforced both tiers).

**Deferred Decisions (Post-MVP):**
- Production hosting/deployment — v1 is local/dev only (docker-compose + npm
  scripts). Single-container model noted as the likely first target when needed.
- Auth / multi-user (NFR4) — out of scope; schema + API kept ready (user_id column,
  resource-oriented routes) but not built.

### Data Architecture

- **Database:** SQLite via **better-sqlite3** (synchronous API — simplest correct
  code for a single-process server; no connection pool, no async ceremony).
- **Schema:** one `tasks` table — `id` (TEXT/UUID PK), `description` (TEXT NOT NULL),
  `completed` (INTEGER 0/1), `created_at` (TEXT ISO-8601 / INTEGER epoch).
  A `user_id` column is intentionally omitted now but the schema/queries are written
  so it can be added without reshaping endpoints (NFR4).
- **Migrations:** explicit, ordered SQL migration files run at startup — NOT ad-hoc
  CREATE TABLE IF NOT EXISTS scattered in code (addendum extensibility note).
- **Validation:** **Zod** schema for a Task lives in the shared package; both the
  Express handlers and the React forms import it. Single source of truth for
  "non-empty/whitespace rejected" (FR1) and "≤ 500 chars".
- **Caching:** none server-side (unwarranted at this scale). Client caching is
  handled by TanStack Query's query cache.

### Authentication & Security

- **Auth:** none in v1 (PRD scope; single user, no accounts).
- **Forward-compat:** routes are resource-oriented so an auth middleware + user
  scoping slot in later without endpoint changes (NFR4).
- **Baseline hardening:** Express `json` body-size limit, input validated by Zod
  before touching the DB, parameterized queries only (better-sqlite3 prepared
  statements) — no string-built SQL.

### API & Communication Patterns

- **Style:** REST over JSON. Endpoints:
  - `GET /api/tasks` — list (ordered: active first, then completed; newest-first
    within each group, per UX IA).
  - `POST /api/tasks` — create.
  - `PATCH /api/tasks/:id` — update description and/or completion.
  - `DELETE /api/tasks/:id` — delete.
- **Error contract:** consistent JSON error shape `{ error: { code, message } }`
  with appropriate HTTP status (400 validation, 404 missing, 500 unexpected).
  Drives the client's rollback + toast (NFR2 / UX error state).
- **Docs:** lightweight — endpoint table in the README; no OpenAPI tooling for v1
  (NFR3). Can be added later.
- **Rate limiting:** out of scope v1 (single local user).

### Frontend Architecture

- **State management:** **TanStack Query v5** owns all server state. Mutations use
  `onMutate` to apply optimistic updates, `onError` to roll back to the snapshot,
  and `onSettled` to reconcile via invalidation/refetch — this is the canonical
  pattern for UX KF-2 and removes the riskiest hand-written code.
- **Local/UI state:** plain React state for ephemeral UI (which row is in inline-edit
  mode, dialog open/closed). No global store (Redux/Zustand) — unjustified here.
- **Component architecture:** shadcn/ui components as editable in-repo source;
  feature components (TaskList, TaskRow, AddTaskForm) compose them.
- **Routing:** none — single screen, no router (per UX).
- **Data fetching transport:** thin typed fetch wrapper; request/response types
  derived from the shared Zod schemas (inferred types, no duplication).

### Infrastructure & Deployment

- **v1 target:** local / development only. `docker-compose` and/or root npm scripts
  to run web + server together; SQLite file on local disk.
- **Build:** Vite builds the SPA; server compiled with tsc (or run via tsx in dev).
- **Deployment (deferred):** when hosting is needed, the intended shape is a single
  container where Express serves the built static SPA and the API from one process,
  with the SQLite file on a mounted volume — no CORS, one deploy unit. Not built in v1.
- **Monitoring/logging:** minimal structured request logging on the server
  (e.g. a small logger or morgan) — enough to debug, no observability stack.
- **CI:** runs lint + Vitest unit + Playwright E2E (defined in the next, patterns step).

### Decision Impact Analysis

**Implementation Sequence:**
1. Monorepo scaffold (workspaces: web / server / shared) + the starter commands.
2. shared/ Zod Task schema + inferred types.
3. server/: SQLite + migrations + REST endpoints (validated by shared schema).
4. web/: TanStack Query setup + typed fetch client + shadcn UI + screens.
5. Tests: Vitest unit (both tiers) + Playwright E2E for KF-1/KF-2.

**Cross-Component Dependencies:**
- The shared Zod schema is the linchpin — both server validation and client types
  derive from it; build it before either tier's logic.
- TanStack Query's rollback contract depends on the server's consistent error shape;
  define the error contract before wiring optimistic mutations.
- Monorepo workspaces enable the shared package; choosing it unblocks "shared
  validation" as a real package rather than copied code.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical Conflict Points Identified:** ~10 areas where AI agents could
diverge — JSON casing across the DB/JS boundary, error envelope shape, REST
route/param style, file/component naming, where shared schemas live, and the
optimistic-mutation lifecycle.

### Naming Patterns

**Database Naming Conventions:**
- Tables: plural snake_case — `tasks`.
- Columns: snake_case — `id`, `description`, `completed`, `created_at`,
  (future) `user_id`.
- Primary key: `id` (TEXT, UUID v4).
- Migration files: ordered, zero-padded — `0001_create_tasks.sql`,
  `0002_*.sql`.

**API Naming Conventions:**
- Endpoints: plural nouns under `/api` — `/api/tasks`, `/api/tasks/:id`.
- Route params: Express `:id` style.
- No verbs in paths — HTTP method carries the action.
- **JSON field casing: camelCase** on the wire (`createdAt`, not `created_at`).
  The server maps snake_case DB rows → camelCase DTOs at the repository boundary,
  exactly once. The client never sees snake_case.

**Code Naming Conventions:**
- React components: PascalCase files + symbols — `TaskRow.tsx` → `TaskRow`.
- Hooks: `useXxx` camelCase — `useTasks.ts`, `useCreateTask.ts`.
- Non-component modules/utilities: camelCase files — `apiClient.ts`, `taskRepo.ts`.
- Functions/variables: camelCase. Types/interfaces: PascalCase (`Task`, `TaskInput`).
- Constants: UPPER_SNAKE_CASE (`MAX_DESCRIPTION_LENGTH`).
- Zod schemas: `xxxSchema` (`taskSchema`, `taskInputSchema`); inferred types via
  `z.infer` (`type Task = z.infer<typeof taskSchema>`).

### Structure Patterns

**Project Organization (npm workspaces):**
- `shared/` — Zod schemas + inferred types ONLY. The single source of truth both
  tiers import. No runtime framework code.
- `server/` — Express app. Layered: `routes/` (HTTP) → `repo/` (SQLite/SQL) →
  uses `shared` for validation. `db/migrations/` holds SQL files.
- `web/` — Vite SPA. `components/ui/` (shadcn, generated), `components/` (feature
  components), `hooks/` (TanStack Query hooks), `lib/` (apiClient).

**File Structure Patterns:**
- Tests co-located as `*.test.ts(x)` next to the unit under test (Vitest).
- E2E tests in a top-level `e2e/` directory (Playwright).
- Env via `.env` per package; never commit real values — provide `.env.example`.

### Format Patterns

**API Response Formats:**
- Success: return the resource(s) directly — `Task` or `Task[]`. No `{data:...}`
  wrapper (NFR3 simplicity).
- Error: ALWAYS `{ "error": { "code": string, "message": string } }`.
  `code` is a stable machine string (`VALIDATION_ERROR`, `NOT_FOUND`,
  `INTERNAL_ERROR`); `message` is human-readable. This shape is what the client's
  rollback/toast logic keys on — it must never vary.
- Status codes: 200 (read/update), 201 (create), 204 (delete, empty body),
  400 (validation), 404 (missing id), 500 (unexpected).

**Data Exchange Formats:**
- JSON field naming: **camelCase** (boundary mapping done server-side, see above).
- Booleans: real JSON `true`/`false` on the wire (DB stores 0/1; map at the repo).
- Timestamps: ISO-8601 UTC strings (`createdAt`).
- IDs: UUID v4 strings, generated server-side on create.

### Communication Patterns

**State Management Patterns (TanStack Query):**
- One query key namespace: `['tasks']` for the list.
- Every mutation follows the SAME optimistic lifecycle:
  `onMutate` → `cancelQueries(['tasks'])`, snapshot previous, apply optimistic
  cache update; `onError(err, vars, ctx)` → restore `ctx.previous` + fire error
  toast; `onSettled` → `invalidateQueries(['tasks'])` to reconcile.
- Optimistic creates use a temporary client-generated UUID, reconciled on settle.
- Immutable cache updates only — never mutate cached objects in place.
- UI-only state (inline-edit target, dialog open) stays in local `useState`,
  never in the query cache.

### Process Patterns

**Error Handling Patterns:**
- Server: a single Express error-handling middleware converts thrown/validation
  errors into the standard error envelope. Route handlers throw typed errors;
  they do not hand-format responses.
- Validation: parse with the shared Zod schema at the top of each write handler;
  a Zod failure becomes `400 VALIDATION_ERROR`.
- Client: the `apiClient` throws on non-2xx, surfacing `error.code/message`.
  TanStack Query `onError` handles rollback + toast (copy from EXPERIENCE.md).
- User-facing copy comes from EXPERIENCE.md → Voice and Tone; never invent new
  error strings.

**Loading State Patterns:**
- Derive from TanStack Query (`isPending`, `isError`) — no hand-rolled loading flags.
- List loading >300ms shows shadcn Skeleton rows; per-action in-flight disables
  the triggering control + shows a spinner (per EXPERIENCE.md).

### Enforcement Guidelines

**All AI Agents MUST:**
- Import task validation/types from `shared/` — never redefine a Task shape locally.
- Map snake_case ↔ camelCase only at the server repository boundary; everything
  above the repo is camelCase.
- Return/expect the exact error envelope `{ error: { code, message } }`.
- Implement every mutation with the onMutate/onError/onSettled optimistic lifecycle.
- Use parameterized prepared statements for all SQL — never string concatenation.

**Pattern Enforcement:**
- ESLint + Prettier enforce code-style/naming; CI fails on lint errors.
- Vitest unit tests assert the error envelope and the repo casing-mapping.
- Deviations are documented in the PR description and reflected back into this file.

### Pattern Examples

**Good:**
- `GET /api/tasks` → `200 [{ "id": "uuid", "description": "...", "completed": false,
  "createdAt": "2026-06-08T10:00:00Z" }]`
- Error → `404 { "error": { "code": "NOT_FOUND", "message": "Task not found" } }`

**Anti-Patterns:**
- ❌ `created_at` leaking to the client. ❌ `{ "data": [...] }` wrappers.
- ❌ A second Task type defined in `web/`. ❌ Mutating TanStack cache in place.
- ❌ Per-handler ad-hoc error JSON. ❌ `completed: 1` on the wire instead of `true`.

## Project Structure & Boundaries

### Complete Project Directory Structure

```
task-app-bmad/
├── README.md                      # endpoint table + run instructions
├── package.json                   # root: npm workspaces, top-level scripts
├── package-lock.json
├── .gitignore
├── .env.example                   # documents required env (e.g. DB path, PORT)
├── docker-compose.yml             # local dev: run web + server together
├── tsconfig.base.json             # shared TS compiler options, extended per pkg
├── .eslintrc.cjs                  # shared lint config
├── .prettierrc
├── .github/
│   └── workflows/
│       └── ci.yml                 # lint + Vitest unit + Playwright E2E
│
├── shared/                        # workspace: @task-app/shared
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts               # re-exports
│       └── task.ts                # taskSchema, taskInputSchema, Task, TaskInput,
│                                  #   MAX_DESCRIPTION_LENGTH (Zod = source of truth)
│
├── server/                        # workspace: @task-app/server
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── src/
│       ├── index.ts               # app bootstrap: run migrations, start listening
│       ├── app.ts                 # express app: json limit, routes, error mw
│       ├── config.ts              # env parsing (PORT, DB_PATH)
│       ├── db/
│       │   ├── connection.ts      # better-sqlite3 instance (singleton)
│       │   ├── migrate.ts         # ordered migration runner (runs at startup)
│       │   └── migrations/
│       │       └── 0001_create_tasks.sql
│       ├── routes/
│       │   └── tasks.ts           # GET/POST/PATCH/DELETE /api/tasks(/:id)
│       ├── repo/
│       │   └── taskRepo.ts        # prepared statements; snake_case↔camelCase map
│       ├── middleware/
│       │   └── errorHandler.ts    # → { error: { code, message } } envelope
│       ├── errors.ts              # typed errors (NotFoundError, ValidationError…)
│       └── __tests__ (co-located *.test.ts)
│           ├── taskRepo.test.ts   # casing map, CRUD against in-memory sqlite
│           └── tasks.routes.test.ts # endpoint + error-envelope assertions
│
├── web/                           # workspace: @task-app/web
│   ├── package.json
│   ├── index.html
│   ├── vite.config.ts             # Vite 7 + @tailwindcss/vite + Vitest config
│   ├── tsconfig.json
│   ├── tsconfig.app.json          # path aliases (@/*) for shadcn
│   ├── components.json            # shadcn config
│   ├── .env.example               # VITE_API_BASE_URL
│   └── src/
│       ├── main.tsx               # React root + QueryClientProvider + Toaster
│       ├── App.tsx                # the single Todo screen (header + list)
│       ├── index.css              # @import "tailwindcss"; teal tokens (DESIGN.md)
│       ├── lib/
│       │   ├── apiClient.ts       # typed fetch wrapper; throws on non-2xx
│       │   ├── queryClient.ts     # TanStack QueryClient setup
│       │   └── utils.ts           # cn() etc. (shadcn)
│       ├── hooks/
│       │   ├── useTasks.ts        # useQuery(['tasks'])
│       │   ├── useCreateTask.ts   # optimistic mutation (onMutate/onError/onSettled)
│       │   ├── useUpdateTask.ts   # toggle complete + edit description
│       │   └── useDeleteTask.ts
│       ├── components/
│       │   ├── ui/                # shadcn generated: button, input, form,
│       │   │                      #   checkbox, card, dialog, skeleton, sonner…
│       │   ├── AddTaskForm.tsx    # header input (FR1)
│       │   ├── TaskList.tsx       # ordering, empty/loading states (FR2, FR11)
│       │   ├── TaskRow.tsx        # checkbox + inline edit + delete (FR3/4/5)
│       │   ├── DeleteTaskDialog.tsx
│       │   └── states/
│       │       ├── EmptyState.tsx
│       │       └── ListSkeleton.tsx
│       └── __tests__ (co-located *.test.tsx)
│           ├── TaskRow.test.tsx
│           └── useCreateTask.test.ts  # optimistic apply + rollback
│
└── e2e/                           # workspace: @task-app/e2e (Playwright)
    ├── package.json
    ├── playwright.config.ts       # webServer: boots web + server
    └── tests/
        ├── capture-and-clear.spec.ts   # KF-1 (add, complete, edit, delete)
        └── offline-hiccup.spec.ts      # KF-2 (optimistic + rollback on failure)
```

### Architectural Boundaries

**API Boundaries:**
- The only external surface is `/api/tasks` (REST/JSON). The web SPA is the sole
  client. In dev, Vite proxies `/api` to the server (configured in vite.config.ts)
  so the browser sees one origin (no CORS).

**Component Boundaries (web):**
- Data crosses into React ONLY through TanStack Query hooks (`hooks/`). Components
  never call `apiClient` directly — they consume hooks. This keeps optimistic/
  rollback logic in one layer.
- shadcn primitives (`components/ui/`) are dumb; feature components compose them.

**Service Boundaries (server):**
- Strict layering: `routes/` (HTTP + Zod parse) → `repo/` (SQL only). Routes never
  touch SQL; repo never touches HTTP. Errors flow up as typed errors and are
  formatted only by `middleware/errorHandler.ts`.

**Data Boundaries:**
- `repo/taskRepo.ts` is the only module that knows SQL and snake_case. It maps DB
  rows ↔ camelCase DTOs. Nothing above it sees `created_at` or `0/1` booleans.
- Migrations are the only path that mutates schema; no implicit CREATE elsewhere.

### Requirements to Structure Mapping

**Feature Mapping (FR → location):**
- FR1 Create → `web/components/AddTaskForm.tsx` + `useCreateTask` →
  `POST /api/tasks` → `routes/tasks.ts` → `repo` → `0001_create_tasks.sql`.
- FR2 View → `web/components/TaskList.tsx` + `useTasks` → `GET /api/tasks`.
- FR3 Complete/reopen → `TaskRow.tsx` checkbox + `useUpdateTask` →
  `PATCH /api/tasks/:id`.
- FR4 Edit (inline) → `TaskRow.tsx` inline edit + `useUpdateTask` → `PATCH`.
- FR5 Delete → `DeleteTaskDialog.tsx` + `useDeleteTask` → `DELETE /api/tasks/:id`.
- FR6 Data model → `shared/src/task.ts` + `0001_create_tasks.sql`.
- FR7 CRUD API → `server/src/routes/tasks.ts` + `repo/taskRepo.ts`.
- FR8 Persistence → `server/src/db/*` (SQLite file via better-sqlite3).
- FR9 Instant feedback → optimistic mutations in `web/hooks/*`.
- FR10 Responsive → Tailwind in `web/components/*` (single breakpoint).
- FR11 Empty/loading/error → `web/components/states/*` + Sonner toasts.

**Cross-Cutting Concerns:**
- Validation → `shared/src/task.ts` (imported by both tiers).
- Error contract → `server/src/middleware/errorHandler.ts` + `apiClient.ts`.
- Optimistic/rollback → `web/hooks/*` (uniform lifecycle).
- Testing → co-located `*.test.*` (Vitest) + `e2e/` (Playwright).

### Integration Points

**Internal Communication:**
- React → hooks → apiClient → HTTP → Express routes → repo → SQLite. One direction,
  one path per concern.

**External Integrations:**
- None in v1. No third-party services, auth providers, or analytics.

**Data Flow (write, optimistic):**
1. User acts → hook `onMutate` snapshots cache + applies optimistic change (instant UI).
2. `apiClient` issues the request; server validates (Zod), writes (repo), returns DTO.
3. Success → `onSettled` invalidates `['tasks']` → refetch reconciles.
4. Failure → `onError` restores snapshot + Sonner toast (UX KF-2).

### File Organization Patterns

**Configuration Files:** root holds shared/workspace config (tsconfig.base,
eslint, prettier, docker-compose, CI); each workspace extends with its own
`package.json`/`tsconfig.json`.

**Source Organization:** by workspace (shared/server/web/e2e), then by role within
each (routes/repo/db on the server; hooks/components/lib on the web).

**Test Organization:** unit tests co-located as `*.test.ts(x)` (Vitest); E2E in the
dedicated `e2e/` workspace (Playwright), keyed to the UX key flows.

**Asset Organization:** minimal — Inter font + Lucide icons via dependencies; no
bespoke static assets in v1.

### Development Workflow Integration

**Development Server Structure:** root `npm run dev` runs server (tsx watch) and
web (vite) concurrently; Vite proxies `/api` → server. SQLite file on local disk.

**Build Process Structure:** `npm run build` → Vite builds `web/dist`; `tsc` compiles
`server`. `shared` is consumed as a workspace package (built or via TS path refs).

**Deployment Structure (deferred):** v1 is local-only. The structure already supports
the future single-container model — server can serve `web/dist` statically with no
layout change when hosting is pursued.

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:**
All choices form a single coherent TypeScript stack. Vite 7 + React + Vitest share
one transform pipeline; shadcn/ui v4 targets Tailwind v4 on Vite (verified current);
TanStack Query v5 is the canonical fit for the UX optimistic pattern; better-sqlite3's
synchronous API suits a single-process Express server. No version conflicts; no
contradictory decisions. The one deferral (production hosting) is deliberate scope,
not an unresolved conflict — the local-only target still composes with everything.

**Pattern Consistency:**
Patterns reinforce the decisions: camelCase-on-the-wire with a single server-side
mapping boundary resolves the SQL/JS casing tension created by SQLite + JS; the
fixed error envelope is exactly what TanStack Query's onError rollback consumes;
the uniform onMutate/onError/onSettled lifecycle makes every mutation behave
identically. Naming conventions are consistent across DB, API, and code.

**Structure Alignment:**
The workspace layout (shared/server/web/e2e) physically enforces the boundaries:
shared/ holds the single Zod source of truth; the repo layer is the only SQL+
snake_case site; hooks are the only data-entry point into React. Structure enables
the patterns rather than fighting them.

### Requirements Coverage Validation ✅

**Functional Requirements Coverage:**
All 11 FRs map to concrete files (see Requirements→Structure mapping):
FR1–FR5 (CRUD UI + mutation hooks + REST routes), FR6 (shared schema + migration),
FR7 (routes + repo), FR8 (SQLite + migrations), FR9 (optimistic hooks),
FR10 (Tailwind responsive), FR11 (state components + Sonner). No orphan FRs.

**Non-Functional Requirements Coverage:**
- NFR1 Performance → optimistic updates make interactions feel instant; Vite-built
  SPA + a trivial SQLite read for initial load.
- NFR2 Reliability → uniform error envelope, rollback-on-failure, transactional
  prepared statements, no partial-write corruption.
- NFR3 Simplicity → boring stack, no superfluous infra, single-screen, direct
  resource responses (no wrappers), hand-rolled lean backend.
- NFR4 Extensibility → resource-oriented routes, user_id-ready schema, explicit
  migrations, no global-list assumptions baked into the data layer.

### Implementation Readiness Validation ✅

**Decision Completeness:** All critical decisions documented with verified versions
(Vite 7, Vitest 4.1.x, TanStack Query v5, shadcn CLI v4 / Tailwind v4). Deferred
items explicitly flagged.

**Structure Completeness:** Complete directory tree specified down to individual
files, with each file's responsibility annotated. Integration points and the
dev-proxy/build/deploy story are defined.

**Pattern Completeness:** Naming, structure, format, communication, and process
patterns are all specified with good/anti-pattern examples and enforceable rules.

### Gap Analysis Results

**Critical Gaps:** None. Nothing blocks implementation.

**Important Gaps:** None blocking. (Production deployment is intentionally deferred
per the v1 local-only decision, not a gap.)

**Nice-to-Have Gaps:**
- OpenAPI/contract docs could be added later (deliberately omitted for v1, NFR3).
- A seed/fixture script for local data would smooth manual testing.
- CI could later add a typecheck-only job and Playwright trace artifacts.

### Validation Issues Addressed

No critical or important issues surfaced. The previously-open PRD questions are now
resolved: list ordering (active-first, newest-within-group, from UX) and max
description length (500 chars, Zod-enforced both tiers).

### Architecture Completeness Checklist

**Requirements Analysis**
- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped

**Architectural Decisions**
- [x] Critical decisions documented with versions
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance considerations addressed

**Implementation Patterns**
- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented

**Project Structure**
- [x] Complete directory structure defined
- [x] Component boundaries established
- [x] Integration points mapped
- [x] Requirements to structure mapping complete

### Architecture Readiness Assessment

**Overall Status:** READY FOR IMPLEMENTATION

**Confidence Level:** High — all 16 checklist items confirmed, no critical gaps,
versions verified against current releases.

**Key Strengths:**
- Single source of truth (shared Zod schema) eliminates client/server drift.
- The riskiest behavior (optimistic + rollback) is handled by a proven library
  with a uniform, testable lifecycle rather than bespoke code.
- Boring, low-ops stack that still honors NFR4 extensibility without paying for it now.
- Tight FR→file traceability gives AI agents an unambiguous implementation map.

**Areas for Future Enhancement:**
- Auth + multi-user (user_id column, route scoping) — accommodated, not built.
- Production hosting (single-container model) when needed.
- Contract docs (OpenAPI) and richer observability if the app grows.

### Implementation Handoff

**AI Agent Guidelines:**
- Follow all architectural decisions exactly as documented.
- Use implementation patterns consistently across all components.
- Respect project structure and boundaries (shared schema, repo casing boundary,
  hooks-only data access, uniform error envelope + mutation lifecycle).
- Refer to this document for all architectural questions.

**First Implementation Priority:**
Initialize the npm-workspaces monorepo and scaffold per the Starter Template
Evaluation commands (create-vite react-ts for web; shadcn init; hand-rolled
Express + better-sqlite3 server; shared Zod package) — this is the first story.
