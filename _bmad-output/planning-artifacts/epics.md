---
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-task-app-bmad-2026-06-08/prd.md
  - _bmad-output/planning-artifacts/prds/prd-task-app-bmad-2026-06-08/addendum.md
  - _bmad-output/planning-artifacts/architecture.md
  - _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md
---

# task-app-bmad - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for task-app-bmad (Todo App), decomposing the requirements from the PRD, UX Design, and Architecture into implementable stories.

## Development Standards

These standards apply to every story in this document. The dev agent must follow them throughout implementation.

### QA Integration

- **Test-as-you-build**: write component and unit tests in the same session as the feature — never defer tests to a later story. Each story's "Test Scenarios" section defines what must be passing before the story is considered done.
- **Component tests are first-class**: React component tests (Vitest + Testing Library) are written alongside the component, not after. A component without its test is an incomplete story.
- **Integration tests gate the API**: every new or modified endpoint must have a passing integration test (supertest or Postman collection) before the story closes.
- **E2E tests run against the real stack**: Playwright tests run against the actual running app (local or composed stack), not mocks. Use `playwright.config.ts` `webServer` to boot the stack automatically.

### Tooling During Development

- **Chrome DevTools MCP**: use during development to inspect DOM, debug React component trees, monitor network requests, and validate CSS token application. Particularly useful for:
  - Verifying teal palette tokens are correctly applied via the computed styles panel
  - Inspecting TanStack Query cache state via React DevTools
  - Confirming optimistic updates appear before network responses settle
  - Debugging Playwright-intercepted network requests
- **Postman MCP** (or supertest): validate API contracts at each endpoint as it is built — do not wait until all endpoints exist to run integration tests.

## Requirements Inventory

### Functional Requirements

FR1: Create task — user adds a new task by entering a short text description; persisted and appears in the list immediately; empty/whitespace-only input rejected.
FR2: View tasks — on opening the app, user sees the full list with no action; each task shows description and completion status.
FR3: Complete / reopen task — user toggles a task between active and completed; completed tasks stay visible but are visually distinguishable from active.
FR4: Edit task — user edits the text of an existing task inline (in place); change persisted and reflected immediately.
FR5: Delete task — user removes a task; it disappears from the list immediately and is removed from storage.
FR6: Task attributes — each task carries description, completion status (active/completed), creation timestamp, and a stable unique identifier.
FR7: CRUD API — backend exposes a small, well-defined API supporting create, read, update, delete; the API is the single source of truth for task data.
FR8: Durable persistence — task data persists across page refreshes and browser sessions; API store and UI stay consistent.
FR9: Instant feedback — add/complete/edit/delete reflect in the UI with no perceptible wait under normal conditions.
FR10: Responsive layout — interface works across desktop and mobile; delivered as a single responsive web app (no native mobile in v1).
FR11: Empty / loading / error states — UI presents sensible states for an empty list, loading, and failures.

### NonFunctional Requirements

NFR1: Performance — core interactions feel instantaneous; initial list loads quickly on a typical connection.
NFR2: Reliability & error handling — client and server handle failures gracefully (failed save, network error) without disrupting flow or corrupting data.
NFR3: Simplicity & maintainability — easy to understand, deploy, and extend; no unnecessary features or complexity.
NFR4: Extensibility — architecture must not preclude later auth and multi-user support (out of scope for v1).

### Additional Requirements

Derived from the Architecture document and PRD addendum — technical/implementation requirements that shape stories:

- AR1: Monorepo scaffold via npm workspaces — `shared/`, `server/`, `web/`, `e2e/` packages under one repo.
- AR2: Starter initialization — `create-vite` (react-ts) for web; `shadcn@latest init` + add (button, input, form, checkbox, card, dialog, skeleton, sonner); hand-rolled Express + better-sqlite3 backend; Tailwind v4 via `@tailwindcss/vite`. (Architecture: "first implementation story".)
- AR3: Shared Zod schema as single source of truth — `shared/src/task.ts` exports `taskSchema`, `taskInputSchema`, inferred `Task`/`TaskInput` types, and `MAX_DESCRIPTION_LENGTH = 500`; imported by both tiers.
- AR4: SQLite persistence via better-sqlite3 (synchronous, single-file); `tasks` table — `id` (TEXT/UUID PK), `description`, `completed` (0/1), `created_at`; `user_id` intentionally omitted but schema written to add it without reshaping endpoints (NFR4).
- AR5: Explicit, ordered SQL migrations run at startup (`db/migrations/0001_create_tasks.sql`) — no ad-hoc CREATE TABLE.
- AR6: REST API, resource-oriented around `/api/tasks` — `GET /api/tasks` (active-first, newest-within-group), `POST`, `PATCH /:id`, `DELETE /:id`.
- AR7: Fixed error envelope `{ error: { code, message } }` with stable codes (`VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`) and status codes (200/201/204/400/404/500); single Express error-handling middleware; typed errors thrown by routes.
- AR8: camelCase-on-the-wire — server maps snake_case DB rows ↔ camelCase DTOs exactly once at the repo boundary; client never sees snake_case or 0/1 booleans.
- AR9: Strict server layering — `routes/` (HTTP + Zod parse) → `repo/` (SQL only, prepared/parameterized statements); routes never touch SQL, repo never touches HTTP.
- AR10: TanStack Query v5 owns all server state; uniform optimistic mutation lifecycle (`onMutate` snapshot+apply → `onError` rollback+toast → `onSettled` invalidate `['tasks']`); hooks are the only data-entry point into React (components never call apiClient directly).
- AR11: Typed fetch wrapper (`apiClient.ts`) throws on non-2xx surfacing `error.code/message`; Vite dev-proxies `/api` → server (no CORS).
- AR12: Testing — Vitest unit tests co-located (`*.test.ts(x)`), Playwright E2E in `e2e/` keyed to KF-1 and KF-2; ESLint + Prettier; CI runs lint + Vitest + Playwright.
- AR13: Baseline hardening — Express JSON body-size limit, Zod validation before DB, parameterized prepared statements only.
- AR14: Local/dev-only deployment in v1 — root `npm run dev` runs server + web concurrently; docker-compose optional; SQLite file on local disk; production hosting deferred.

### UX Design Requirements

Extracted from DESIGN.md (visual identity) and EXPERIENCE.md (behavioral contract):

- UX-DR1: Teal design-token system — map shadcn CSS variables to the DESIGN.md teal palette (light-mode-first): background `#F8FAFA`, foreground `#134E4A`, primary `#0D9488`, destructive `#DC2626`, border `#E2E8F0`, ring = primary; teal is the single brand hue (carries focus, primary actions, and completed state).
- UX-DR2: Typography & layout tokens — Inter font (`font-display: swap`, system fallback), 16px min body, line-height 1.5; 4px spacing grid; single centered `max-w-xl` (~576px) column collapsing to `1rem` gutters on mobile; `--radius: 0.5rem`; descriptions wrap, never truncate.
- UX-DR3: Single-screen IA — header (title + add input) over a scrollable task list; no navigation chrome, no routing.
- UX-DR4: List ordering — active tasks above completed; newest-first within each group.
- UX-DR5: Add-task interaction — Enter or Add button commits; whitespace-only rejected with inline message; field clears and refocuses on success for rapid entry; placeholder "Add a task…".
- UX-DR6: Inline-edit interaction — clicking the description swaps it for an input seeded with current text; Enter/blur saves, Esc cancels & restores; empty save rejected (reverts).
- UX-DR7: Delete confirmation Dialog — shadcn Dialog with copy "Delete this task? This can't be undone."; destructive (red) confirm, cancel dismisses.
- UX-DR8: Completion is multi-signal — teal check + strikethrough + dimmed text (never color alone); completed tasks dimmed below active, never hidden/removed.
- UX-DR9: Empty state — friendly prompt "Nothing here yet. Add your first task above." pointing at the add input; never a blank screen.
- UX-DR10: Loading state — Skeleton rows (>300ms) with `animate-pulse`, reserved row height to prevent layout shift.
- UX-DR11: Optimistic + error UX — UI updates immediately; on failure roll back the change and surface a Sonner toast "Couldn't save — check your connection and try again."; never lose the user's typed text; per-action busy disables the control + shows spinner to prevent double submission (KF-2).
- UX-DR12: Keyboard & motion — Enter commits add/edit, Esc cancels edit, Space toggles focused checkbox, Tab order follows visual order; 150–300ms transitions on hover/check/row-removal, strictly disabled under `prefers-reduced-motion`.
- UX-DR13: Touch & responsive — all targets ≥ 44×44px; row actions reveal on hover (desktop ≥640px) but are always visible on touch/mobile (<640px); verify at 375 / 768 / 1024 / 1440px.
- UX-DR14: Accessibility floor — text contrast ≥ 4.5:1 (palette built to clear this); visible focus ring on every interactive element; icon-only buttons carry `aria-label` ("Edit task", "Delete task"); real `<label>` (shadcn FormLabel) on add + inline-edit fields; Lucide SVG icons (never emoji); checkbox exposes checked state to assistive tech.

### FR Coverage Map

FR1: Epic 1 — Create task (add-task form → POST /api/tasks)
FR2: Epic 1 — View tasks (task list → GET /api/tasks)
FR3: Epic 2 — Complete/reopen (checkbox → PATCH /api/tasks/:id)
FR4: Epic 2 — Inline edit (inline edit → PATCH /api/tasks/:id)
FR5: Epic 2 — Delete (confirmation dialog → DELETE /api/tasks/:id)
FR6: Epic 1 — Task data model (shared Zod schema + SQLite migration)
FR7: Epic 1 (create/read) + Epic 2 (update/delete) — each endpoint built alongside its feature
FR8: Epic 1 — Durable persistence (SQLite + explicit migrations)
FR9: Epic 1 (optimistic add) + Epic 2 (optimistic toggle/edit/delete) — per-mutation optimistic pattern
FR10: Both epics — responsive layout established in Epic 1, verified through Epic 2
FR11: Epic 1 — Empty/loading/error states (established with capture foundation)

## Epic List

### Epic 1: Task Capture
A user can open the app and reliably capture tasks. Establishes the monorepo scaffold, shared Zod schema, teal design system, the POST/GET API over SQLite with persistence, and the add-task + view experience — including empty/loading/error states and the optimistic-add-with-rollback pattern (proving the riskiest behavior on the simplest mutation).
**Standalone value:** a working capture inbox — add tasks, see them, survives refresh.
**FRs covered:** FR1, FR2, FR6, FR7 (create/read), FR8, FR9 (add), FR10, FR11

### Epic 2: Task Lifecycle Management
A user can manage tasks through their full life — toggle complete/reopen, edit inline, and delete with confirmation. Adds the PATCH/DELETE endpoints and wires each into an optimistic, rollback-safe mutation; completed tasks are visually distinguished (multi-signal: teal check + strikethrough + dimmed text).
**Standalone value:** full task management on top of Epic 1's capture.
**FRs covered:** FR3, FR4, FR5, FR7 (update/delete), FR9 (toggle/edit/delete), FR10

### Epic 3: Containerization & Local Orchestration
A developer can build, run, and manage the full application stack — frontend, backend, and SQLite persistence — using a single `docker compose up`, with environment-specific configuration and observable container health.
**Standalone value:** reproducible local environment; no "works on my machine"; onboarding reduced to one command.
**Dependency:** Epic 1 must be complete (runnable server + built frontend).
**Requirements covered:** AR14 (promoted from optional to required), health check endpoint, Dockerfiles, Docker Compose orchestration, environment profiles.

### Epic 4: Quality Assurance
A developer/QA engineer has verified the application meets coverage, performance, accessibility, and security standards through systematic audits, with all findings documented and remediated.
**Standalone value:** confidence the shipped app is correct, fast, accessible, and secure — not just feature-complete.
**Dependency:** Epics 1–3 must be complete (code exists to audit).

## Epic 1: Task Capture

A user can open the app and reliably capture tasks. Establishes the monorepo scaffold, shared Zod schema, teal design system, the POST/GET API over SQLite with persistence, and the add-task + view experience — including empty/loading/error states and the optimistic-add-with-rollback pattern.

### Story 1.1: Monorepo Scaffold & Shared Schema

As a **developer**,
I want the project initialized as an npm-workspaces monorepo with the correct stack and a shared Zod schema,
So that all subsequent stories have a consistent, dependency-free foundation to build on.

**Acceptance Criteria:**

**Given** the repository is freshly cloned
**When** the developer runs `npm install` at the root
**Then** all four workspaces resolve (`shared`, `server`, `web`, `e2e`) with no errors

**Given** the workspace is installed
**When** a developer imports from `@task-app/shared`
**Then** they receive `taskSchema`, `taskInputSchema`, the inferred `Task` and `TaskInput` types, and `MAX_DESCRIPTION_LENGTH = 500`

**Given** the `web` workspace
**When** the developer runs `npm run dev` in `web/`
**Then** the Vite dev server starts and the browser shows the default Vite+React scaffold (placeholder only — no feature UI yet)

**Given** the `web` workspace
**When** shadcn components are added (button, input, form, checkbox, card, dialog, skeleton, sonner)
**Then** all components are present under `web/src/components/ui/` and `components.json` is correctly configured

**Given** the repository root
**When** the developer runs `npm run dev`
**Then** both the Vite dev server (`web/`) and the Express server start concurrently without errors; the app is accessible in the browser and the API is reachable at `/api/tasks`

**Given** the `shared`, `server`, and `web` packages
**When** the developer runs `npm run lint` at the root
**Then** ESLint + Prettier pass with zero errors

**Given** the `shared` package
**When** the developer runs `npm run test`
**Then** Vitest finds and passes the schema unit tests (validates a valid task, rejects empty description, rejects description > 500 chars)

**Test Scenarios:**

**Unit Tests (Vitest):**
- `task.schema.test.ts`: valid task object passes `taskSchema`; empty string rejected; whitespace-only string rejected; 501-char description rejected; 500-char description accepted; `MAX_DESCRIPTION_LENGTH` equals `500`

**Integration Tests:** N/A — no runtime surfaces yet; schema correctness is the only contract to verify at this stage.

**E2E Tests:** N/A — deferred until UI exists (Story 1.3+).

### Story 1.2: Backend — SQLite Persistence & REST API (Create + Read)

As a **user**,
I want my tasks saved to a backend database and retrieved when I open the app,
So that my task list persists across page refreshes and browser sessions.

**Acceptance Criteria:**

**Given** the server starts
**When** the migration runner executes
**Then** `0001_create_tasks.sql` creates the `tasks` table (`id` TEXT PK, `description` TEXT NOT NULL, `completed` INTEGER 0/1, `created_at` TEXT ISO-8601) without errors; subsequent starts are idempotent

**Given** a valid `POST /api/tasks` request with `{ "description": "Email the accountant" }`
**When** the handler processes it
**Then** it returns `201` with `{ "id": "<uuid-v4>", "description": "Email the accountant", "completed": false, "createdAt": "<ISO-8601>" }` — camelCase, boolean `false`, UUID string

**Given** a `POST /api/tasks` request with an empty or whitespace-only description
**When** the handler processes it
**Then** it returns `400 { "error": { "code": "VALIDATION_ERROR", "message": "..." } }`

**Given** a `POST /api/tasks` request with a description longer than 500 characters
**When** the handler processes it
**Then** it returns `400 { "error": { "code": "VALIDATION_ERROR", "message": "..." } }`

**Given** tasks exist in the database
**When** `GET /api/tasks` is called
**Then** it returns `200` with all tasks, ordered active-first then completed, newest-first within each group; all fields camelCase with boolean `completed` (never 0/1)

**Given** the server throws an unexpected error
**When** any route fails
**Then** the error middleware returns `500 { "error": { "code": "INTERNAL_ERROR", "message": "..." } }` — the exact envelope shape, always

**Test Scenarios:**

**Unit Tests (Vitest — co-located `*.test.ts`):**
- `taskRepo.test.ts`: `insert()` persists a row and returns a camelCase DTO with boolean `completed`; `findAll()` returns rows ordered active-first/newest-within-group; snake_case columns (`created_at`, `0/1`) never appear in the returned object; UUID is a valid v4 string
- `errorHandler.test.ts`: typed `ValidationError` → `400 VALIDATION_ERROR` envelope; `NotFoundError` → `404 NOT_FOUND`; untyped `Error` → `500 INTERNAL_ERROR`

**Integration Tests (Postman collection or `supertest` — `npm run test:integration` in `server/`):**
- `POST /api/tasks` — happy path: `201`, response matches `taskSchema`, `id` is UUID, `completed` is `false`
- `POST /api/tasks` — empty description: `400 VALIDATION_ERROR` envelope
- `POST /api/tasks` — description > 500 chars: `400 VALIDATION_ERROR` envelope
- `GET /api/tasks` — returns array; active tasks precede completed; within each group newest timestamp is first
- `GET /api/tasks` — empty DB returns `200 []`
- Any route — simulated internal error returns `500 INTERNAL_ERROR` envelope; no raw stack trace exposed

**E2E Tests (Playwright):** Deferred to Story 1.4 when UI exists.

### Story 1.3: Frontend Shell — Design System, Task List & States

As a **user**,
I want to open the app and immediately see my task list (or a clear empty/loading state),
So that I have confidence the app is working and know exactly where to start.

**Acceptance Criteria:**

**Given** the teal palette tokens are defined in `web/src/index.css`
**When** the app loads
**Then** shadcn CSS variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--ring`) match the DESIGN.md values; Inter font is loaded with `font-display: swap`

**Given** `main.tsx` renders
**When** the app mounts
**Then** `QueryClientProvider`, `Toaster` (Sonner), and `App` are all present in the React tree

**Given** the task list is fetching for more than 300ms
**When** the user views the page
**Then** `ListSkeleton` shows animated pulse rows with reserved height; no layout shift occurs when content arrives

**Given** the API returns an empty array
**When** the task list renders
**Then** `EmptyState` displays "Nothing here yet. Add your first task above." with no blank screen; the add input area is visible above it

**Given** the API returns tasks
**When** the task list renders
**Then** active tasks appear above completed tasks; within each group, newest-first; each row shows description and completion status

**Given** the app is viewed on a mobile viewport (375px wide)
**When** the layout renders
**Then** the task list is full-width with `1rem` gutters; text is ≥ 16px; no horizontal overflow

**Given** the app is viewed on desktop (≥ 640px)
**When** the layout renders
**Then** the task list is centered at `max-w-xl` (~576px) with comfortable gutters

**Given** `apiClient.ts` receives a non-2xx response
**When** any fetch is made
**Then** it throws with `{ code, message }` matching the server error envelope, surfacing correctly to TanStack Query's `isError` state

**Test Scenarios:**

**Unit Tests (Vitest — co-located `*.test.tsx`):**
- `EmptyState.test.tsx`: renders the exact copy "Nothing here yet. Add your first task above."
- `ListSkeleton.test.tsx`: renders the expected number of skeleton rows; `animate-pulse` class present
- `TaskList.test.tsx`: given `isLoading=true` renders skeleton; given empty array renders `EmptyState`; given task array renders one row per task, active above completed
- `useTasks.test.ts`: with mocked `apiClient`, query key is `['tasks']`; on success data is typed `Task[]`; on error `isError` is true
- `apiClient.test.ts`: non-2xx response throws with `error.code` and `error.message` matching server envelope

**Integration Tests:** N/A — frontend shell has no additional server contract beyond Story 1.2; Vite proxy wiring is verified by E2E.

**E2E Tests (Playwright — `e2e/tests/`):**
- Empty state: navigate to `/`; API returns `[]`; assert "Nothing here yet." text is visible
- Loading skeleton: intercept `GET /api/tasks` with 500ms delay; assert skeleton rows visible; release — assert tasks appear without layout shift
- Responsive — mobile: set viewport 375×812; assert no horizontal scroll; assert text size ≥ 16px
- Responsive — desktop: set viewport 1280×800; assert task list width ≤ 576px and centered

### Story 1.4: Add Task with Optimistic Updates

As a **user**,
I want to type a task description and add it to my list instantly,
So that capturing a thought feels immediate and I can keep adding without waiting.

**Acceptance Criteria:**

**Given** the add input is empty
**When** the user views the header
**Then** the input shows placeholder "Add a task…" and an Add button; both are keyboard-accessible with a visible focus ring

**Given** the user types a description and presses Enter or clicks Add
**When** the mutation fires
**Then** the task appears at the top of the active group immediately (optimistic update), before the API responds; the input clears and focus returns to it for rapid entry

**Given** the optimistic task is in the list
**When** the API responds with `201`
**Then** `onSettled` invalidates `['tasks']` and reconciles the list; the task remains visible with its server-assigned `id` and `createdAt`

**Given** the API request fails (network error or 5xx)
**When** `onError` fires
**Then** the optimistic task is removed (cache rolled back to snapshot); a Sonner toast displays "Couldn't save — check your connection and try again."; the user's typed text is NOT lost — it is restored to the input field

**Given** the user submits an empty or whitespace-only description
**When** client-side validation runs
**Then** the request is never sent; an inline validation message is shown; the input retains focus

**Given** the user submits a description longer than 500 characters
**When** client-side validation runs
**Then** the request is never sent; an inline character-limit message is shown

**Given** the add request is in-flight
**When** the user views the Add button
**Then** it is disabled and shows a spinner; double-submission is impossible

**Given** a successful add
**When** the user views the task list
**Then** the new task appears above any existing active tasks (newest-first within active group); completed tasks remain below

**Given** keyboard navigation
**When** the user presses Enter in the input
**Then** the task is submitted (same as clicking Add); Tab order moves naturally from input → Add button → first task row

**Given** `prefers-reduced-motion` is enabled
**When** the task row animates in
**Then** the transition is disabled; the task appears immediately without animation

**Test Scenarios:**

**Unit Tests (Vitest):**
- `useCreateTask.test.ts`: `onMutate` — cancels `['tasks']` queries, snapshots previous cache, applies optimistic item with temporary client UUID; `onError` — restores snapshot; `onSettled` — calls `invalidateQueries(['tasks'])`
- `AddTaskForm.test.tsx`: empty submit shows validation message, does not call mutation; whitespace-only submit shows validation message; valid submit calls mutation with trimmed description; input clears on successful mutation; Add button is disabled while `isPending`

**Integration Tests (Postman / supertest):**
- `POST /api/tasks` with valid 1-char description: `201`, task persisted and returned by subsequent `GET /api/tasks`
- `POST /api/tasks` with valid 500-char description: `201`
- `POST /api/tasks` with 501-char description: `400 VALIDATION_ERROR`
- `POST /api/tasks` with `{ "description": "   " }` (spaces only): `400 VALIDATION_ERROR`

**E2E Tests (Playwright — `e2e/tests/capture-and-clear.spec.ts`):**
- **KF-1 — Create todo**: navigate to `/`; type "Email the accountant" in the add input; press Enter; assert task appears at top of list immediately; assert input is cleared and focused; assert task persists after page reload
- **Empty state → first task**: start with empty DB; assert "Nothing here yet." visible; add a task; assert empty state gone, task visible
- **Rapid entry**: add three tasks in quick succession; assert all three appear in correct newest-first order
- **Error handling — network failure**: intercept `POST /api/tasks` and force a network error; assert optimistic task disappears; assert Sonner toast "Couldn't save…" is visible; assert input is restored with typed text
- **KF-2 — Offline hiccup**: intercept `POST /api/tasks` with `500` response; assert optimistic apply then rollback; assert toast visible; assert no data corruption on subsequent successful add

## Epic 2: Task Lifecycle Management

A user can manage tasks through their full life — toggle complete/reopen, edit inline, and delete with confirmation. Adds the PATCH/DELETE endpoints and wires each into an optimistic, rollback-safe mutation; completed tasks are visually distinguished (multi-signal: teal check + strikethrough + dimmed text).

### Story 2.1: Complete / Reopen Task

As a **user**,
I want to toggle a task between active and completed with a single click,
So that I can track what's done without removing tasks from view.

**Acceptance Criteria:**

**Given** an active task in the list
**When** the user clicks its checkbox
**Then** the task immediately shows the multi-signal completed state: teal check, strikethrough on the description, dimmed text — before the API responds (optimistic update); it moves below all active tasks

**Given** a completed task
**When** the user clicks its checkbox again
**Then** the task immediately reverts to the active state and moves back above completed tasks

**Given** the `PATCH /api/tasks/:id` request with `{ "completed": true/false }`
**When** the handler processes it
**Then** it returns `200` with the full updated task DTO (camelCase, boolean `completed`)

**Given** a `PATCH` request for a non-existent `id`
**When** the handler processes it
**Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`

**Given** the toggle API request fails
**When** `onError` fires
**Then** the checkbox reverts to its prior state (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."

**Given** the toggle is in-flight
**When** the user views the checkbox
**Then** it is disabled to prevent double-submission

**Given** keyboard navigation
**When** a task row has focus and the user presses Space
**Then** the checkbox toggles (same as a click)

**Given** the checkbox
**When** rendered
**Then** it exposes its checked state to assistive technology (Radix handles this); completed tasks are never color-alone — strikethrough + dimmed text also signal completion

**Test Scenarios:**

**Unit Tests (Vitest):**
- `useUpdateTask.test.ts`: `onMutate` — snapshots `['tasks']` cache, applies optimistic `completed` flip; `onError` — restores snapshot; `onSettled` — invalidates `['tasks']`
- `TaskRow.test.tsx`: completed task renders with strikethrough class, dimmed opacity, and checked checkbox; active task renders without those styles; checkbox is disabled while `isPending`
- `taskRepo.test.ts` (extend): `update()` with `{ completed: true }` persists `1` in DB and returns `{ completed: true }` in DTO; returns `null` for unknown id

**Integration Tests (Postman / supertest):**
- `PATCH /api/tasks/:id` — toggle to completed: `200`, `completed: true` in response
- `PATCH /api/tasks/:id` — toggle back to active: `200`, `completed: false`
- `PATCH /api/tasks/:id` — unknown id: `404 NOT_FOUND` envelope
- `GET /api/tasks` after toggle: completed task appears below active tasks in list ordering

**E2E Tests (Playwright — `e2e/tests/capture-and-clear.spec.ts`):**
- **Complete todo**: add a task; click its checkbox; assert teal check + strikethrough + dimmed text appear immediately; assert task moves below active group; assert state persists after reload
- **Reopen todo**: click checkbox on a completed task; assert it returns to active styling and moves above completed group
- **Error handling**: intercept `PATCH` with `500`; assert checkbox reverts; assert toast visible
- **Keyboard**: focus a task row via Tab; press Space; assert checkbox toggles

### Story 2.2: Inline Edit Task Description

As a **user**,
I want to click a task's text and edit it in place,
So that I can fix typos and update descriptions without leaving the list.

**Acceptance Criteria:**

**Given** an active or completed task row
**When** the user clicks the task description text
**Then** an input field replaces the description text, pre-seeded with the current text; focus is placed at the end of the input

**Given** the inline edit input is open
**When** the user changes the text and presses Enter or moves focus away (blur)
**Then** the description updates optimistically in the list immediately; `PATCH /api/tasks/:id` is sent with `{ "description": "<new text>" }`; on `onSettled` the list reconciles with the server response

**Given** the inline edit input is open
**When** the user presses Escape
**Then** the input closes and the original description is restored; no API request is made

**Given** the user saves an empty or whitespace-only description via Enter or blur
**When** client-side validation runs
**Then** the request is never sent; the input reverts to the prior description

**Given** the user saves a description longer than 500 characters
**When** client-side validation runs
**Then** the request is never sent; an inline character-limit message is shown

**Given** the `PATCH /api/tasks/:id` request with `{ "description": "<new text>" }`
**When** the handler processes it
**Then** it returns `200` with the full updated task DTO

**Given** a `PATCH` request for a non-existent `id`
**When** the handler processes it
**Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`

**Given** the PATCH request fails
**When** `onError` fires
**Then** the description reverts to the original text (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."; the user's edited text is NOT silently lost

**Given** an edit is in-flight
**When** the user views the inline input
**Then** it is disabled and a spinner is shown; the edit and delete row action buttons are also disabled to prevent concurrent mutations on the same task

**Given** the edit input is rendered
**When** the component mounts
**Then** it uses a real `<label>` (shadcn `FormLabel`, visually hidden) for accessibility; the input has a visible focus ring matching `--ring`

**Given** desktop viewport (≥ 640px)
**When** a task row is not in edit mode
**Then** the Edit (pencil) icon button is visible on hover only; `aria-label="Edit task"` is always present

**Given** mobile viewport (< 640px)
**When** a task row is not in edit mode
**Then** the Edit icon button is always visible (no hover dependency); tap target ≥ 44×44px

**Test Scenarios:**

**Unit Tests (Vitest):**
- `useUpdateTask.test.ts` (extend): `onMutate` with `{ description: "new" }` — applies optimistic description update to cache; `onError` — restores prior description from snapshot; `onSettled` — invalidates `['tasks']`
- `TaskRow.test.tsx` (extend): clicking description text enters edit mode with input pre-seeded with current value; pressing Escape exits edit mode and restores original text; empty blur does not call mutation and reverts; edit button has `aria-label="Edit task"`; edit input is disabled while `isPending`

**Integration Tests (Postman / supertest):**
- `PATCH /api/tasks/:id` — update description: `200`, updated `description` in response, `completed` unchanged
- `PATCH /api/tasks/:id` — empty description: `400 VALIDATION_ERROR`
- `PATCH /api/tasks/:id` — description > 500 chars: `400 VALIDATION_ERROR`
- `PATCH /api/tasks/:id` — unknown id: `404 NOT_FOUND` envelope
- `PATCH /api/tasks/:id` — simultaneous description + completed fields: `200`, both fields updated in response

**E2E Tests (Playwright — `e2e/tests/capture-and-clear.spec.ts`):**
- **Edit todo**: add a task; click its description; assert input appears with pre-seeded text; clear and type "Updated task"; press Enter; assert updated text visible in list; assert persists after reload
- **Cancel edit**: click description to open edit; press Escape; assert original text restored, input gone
- **Empty save reverts**: open edit; clear all text; blur input; assert original text restored, no API call made
- **Error handling**: intercept `PATCH` with `500`; assert description reverts; assert toast visible; assert original text still shown
- **Mobile edit button**: set viewport 375×812; assert Edit button visible without hover; assert tap target ≥ 44px

### Story 2.3: Delete Task with Confirmation

As a **user**,
I want to delete a task after confirming my intent,
So that I can clean up my list without risking accidental removal.

**Acceptance Criteria:**

**Given** a task row
**When** the user clicks the Delete (trash) icon button
**Then** a shadcn Dialog opens with the copy "Delete this task? This can't be undone." and two buttons: a destructive "Delete" (red) and a "Cancel"

**Given** the confirmation Dialog is open
**When** the user clicks "Cancel" or presses Escape
**Then** the Dialog closes; the task remains in the list; no API request is made

**Given** the confirmation Dialog is open
**When** the user clicks the destructive "Delete" button
**Then** the task disappears from the list immediately (optimistic delete); `DELETE /api/tasks/:id` is sent; on `onSettled` the list reconciles

**Given** the `DELETE /api/tasks/:id` request
**When** the handler processes it
**Then** it returns `204` with an empty body; the task is removed from the database

**Given** a `DELETE` request for a non-existent `id`
**When** the handler processes it
**Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`

**Given** the DELETE request fails
**When** `onError` fires
**Then** the task is restored to the list at its original position (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."

**Given** the delete is in-flight
**When** the user views the Dialog's confirm button
**Then** it is disabled and shows a spinner; double-submission is impossible

**Given** the Delete icon button
**When** rendered
**Then** it carries `aria-label="Delete task"`; uses a Lucide trash icon (never emoji); destructive confirm button uses `--destructive` color token

**Given** desktop viewport (≥ 640px)
**When** a task row is not being deleted
**Then** the Delete icon button is visible on hover only

**Given** mobile viewport (< 640px)
**When** a task row is not being deleted
**Then** the Delete icon button is always visible; tap target ≥ 44×44px

**Given** after all tasks are deleted
**When** the list re-renders
**Then** the `EmptyState` ("Nothing here yet. Add your first task above.") is displayed

**Test Scenarios:**

**Unit Tests (Vitest):**
- `useDeleteTask.test.ts`: `onMutate` — snapshots `['tasks']` cache, removes the target task optimistically; `onError` — restores snapshot; `onSettled` — invalidates `['tasks']`
- `DeleteTaskDialog.test.tsx`: Cancel button closes dialog without calling mutation; confirm button calls mutation with correct task id; confirm button is disabled while `isPending`; dialog has correct copy "Delete this task? This can't be undone."; delete button has destructive styling
- `TaskRow.test.tsx` (extend): delete button has `aria-label="Delete task"`; clicking delete button opens the Dialog; on mobile viewport delete button is always visible
- `taskRepo.test.ts` (extend): `remove()` deletes the row and returns `true`; `remove()` for unknown id returns `false` (mapped to `404` in the route)

**Integration Tests (Postman / supertest):**
- `DELETE /api/tasks/:id` — existing task: `204`, empty body; subsequent `GET /api/tasks` does not include the deleted task
- `DELETE /api/tasks/:id` — unknown id: `404 NOT_FOUND` envelope
- `DELETE /api/tasks/:id` — last task in DB: `204`; `GET /api/tasks` returns `[]`

**E2E Tests (Playwright — `e2e/tests/capture-and-clear.spec.ts`):**
- **Delete todo**: add a task; click its Delete button; assert Dialog opens with correct copy; click "Delete"; assert task removed from list immediately; assert persists after reload
- **Cancel delete**: click Delete button; assert Dialog opens; click "Cancel"; assert task still in list; assert no API call
- **Escape to cancel**: open Dialog; press Escape; assert Dialog closed; task still present
- **Delete last task → empty state**: delete all tasks one by one; assert `EmptyState` appears after last deletion
- **Error handling**: intercept `DELETE` with `500`; click confirm in Dialog; assert task reappears in list; assert toast "Couldn't save…" visible
- **Mobile delete button**: set viewport 375×812; assert Delete button visible without hover; assert tap target ≥ 44px
- **Full KF-1 flow** (`capture-and-clear.spec.ts` end-to-end): add 3 tasks → complete 2 → edit 1 → delete 1 → reload → assert correct final state

## Epic 3: Containerization & Local Orchestration

A developer can build, run, and manage the full application stack — frontend, backend, and SQLite persistence — using a single `docker compose up`, with environment-specific configuration and observable container health.

### Story 3.1: Backend Health Check Endpoint

As a **developer/operator**,
I want the backend to expose a `/health` endpoint,
So that Docker and other tooling can verify the service is alive and ready to serve traffic.

**Acceptance Criteria:**

**Given** the server is running
**When** `GET /health` is called
**Then** it returns `200 { "status": "ok", "db": "ok" }` confirming server and DB connectivity; no authentication required

**Given** the SQLite database file is missing or unreadable
**When** `GET /health` is called
**Then** it returns `503 { "status": "error", "db": "error" }` — always a deliberate status, never a raw 500

**Given** any error occurs inside the health handler
**When** `GET /health` is called
**Then** the endpoint still returns valid JSON; the error is logged server-side; the task error middleware does NOT intercept it — response shape is health-specific (`{ status, db }`), not `{ error: { code, message } }`

**Test Scenarios:**

**Unit Tests (Vitest):**
- `health.routes.test.ts`: valid DB connection → `200 { status: "ok", db: "ok" }`; mocked unreadable DB → `503 { status: "error", db: "error" }`; handler never throws — always returns structured JSON

**Integration Tests (supertest):**
- `GET /health` against running server: `200`, `Content-Type: application/json`, body contains `status: "ok"`
- Response shape is health-specific — does not match task error envelope

**E2E / Container Tests:**
- After `docker compose up`, `curl http://localhost:{PORT}/health` returns `200 { status: "ok", db: "ok" }` within container `start_period`

### Story 3.2: Dockerfiles — Frontend & Backend

As a **developer**,
I want optimized, production-ready Dockerfiles for the frontend and backend,
So that both services build into lean, secure images runnable in any environment.

**Acceptance Criteria:**

**Given** `server/Dockerfile`
**When** `docker build` runs
**Then** a multi-stage build is used: a `builder` stage compiles TypeScript; a `runner` stage copies only compiled output and production `node_modules` — no dev dependencies or source TypeScript in the final image

**Given** `web/Dockerfile`
**When** `docker build` runs
**Then** a multi-stage build is used: a `builder` stage runs `npm run build` (Vite); an nginx stage serves only the built `dist/` — no Node.js or source files in the final image

**Given** both Dockerfiles
**When** the container starts
**Then** the process runs as a non-root user (`USER node` or dedicated `appuser`); no process runs as UID 0

**Given** the backend Dockerfile
**When** Docker evaluates container health
**Then** a `HEALTHCHECK` instruction calls `GET /health` (Story 3.1) with `--interval=30s --timeout=5s --start-period=10s --retries=3`

**Given** the frontend Dockerfile (nginx)
**When** Docker evaluates container health
**Then** a `HEALTHCHECK` instruction probes the nginx static serve at a defined interval

**Given** both images
**When** built
**Then** `.dockerignore` files exclude `node_modules`, `.env`, `*.test.*`, `e2e/`, `_bmad*` — build context is minimal

**Test Scenarios:**

**Unit Tests:** N/A — tested at build/runtime level.

**Integration / Build Tests:**
- `docker build -f server/Dockerfile -t task-app-server .` exits `0`
- `docker build -f web/Dockerfile -t task-app-web .` exits `0`
- `docker inspect task-app-server` — `User` field is non-root
- `docker inspect task-app-web` — `User` field is non-root
- `docker inspect task-app-server` — `Healthcheck` is defined with correct command

**E2E / Container Tests:**
- `docker run -d task-app-server`; after `start_period`: `docker inspect --format='{{.State.Health.Status}}'` returns `healthy`
- `docker run -d task-app-web`; `docker inspect` returns `healthy`

### Story 3.3: Docker Compose Orchestration

As a **developer**,
I want a `docker-compose.yml` that starts the full stack with a single command,
So that I can run the application locally without manual setup of each service.

**Acceptance Criteria:**

**Given** the project root
**When** `docker compose up` is run
**Then** both `web` and `server` services start; frontend accessible at `http://localhost:3000` and backend at `http://localhost:4000` (or configured ports)

**Given** the `server` service
**When** the container starts
**Then** a named volume mounts the SQLite database file (e.g., `sqlite-data:/app/data`); data persists across `docker compose down` + `docker compose up` cycles; `docker compose down -v` explicitly removes volumes (documented)

**Given** the `web` service
**When** the browser makes API requests to `/api/*`
**Then** requests are proxied to the `server` service via Docker internal networking — no CORS issues; browser never needs the backend container address directly

**Given** both services
**When** `docker compose ps` is run
**Then** both report `healthy` status (from Story 3.2 `HEALTHCHECK` instructions)

**Given** `docker compose logs -f`
**When** run
**Then** structured logs from both services stream; server request logs are visible

**Given** a required environment variable is missing from `.env`
**When** `docker compose up` is run
**Then** Compose fails with a clear error naming the missing variable — no silent defaults for required config

**Test Scenarios:**

**Unit Tests:** N/A.

**Integration / Compose Tests:**
- `docker compose up -d` exits `0`; `docker compose ps` shows both services `running (healthy)`
- `curl http://localhost:3000` returns `200`
- `curl http://localhost:4000/health` returns `200 { status: "ok", db: "ok" }`
- `curl http://localhost:3000/api/tasks` returns `200 []` (proxied through frontend to backend)
- `docker compose down && docker compose up -d`; assert previously created tasks still present (volume persistence)
- `docker compose logs server` contains at least one structured log line

**E2E Tests (Playwright against composed stack):**
- Run full KF-1 flow (add, complete, edit, delete) against `http://localhost:3000` with composed stack — confirms end-to-end wiring in containers, not just local `npm run dev`

### Story 3.4: Environment Config & Compose Profiles

As a **developer**,
I want environment-specific configuration via `.env` files and Compose profiles,
So that I can run the app in `dev` and `test` modes with appropriate settings without changing code.

**Acceptance Criteria:**

**Given** the project root
**When** `.env.example` is present
**Then** it documents every required and optional environment variable used by Compose, server, and frontend (e.g., `SERVER_PORT`, `DB_PATH`, `VITE_API_BASE_URL`); committed to repo; actual `.env` is gitignored

**Given** a developer copies `.env.example` to `.env` with no changes
**When** `docker compose up` is run
**Then** the stack starts successfully with sensible development defaults — zero manual config needed for first-time setup

**Given** the `--profile test` Compose profile
**When** `docker compose --profile test up` is run
**Then** the stack starts with an isolated test database (e.g., `DB_PATH=/app/data/test.db`) so E2E tests do not pollute the development database; each CI run starts against a clean database state

**Given** environment variables in `docker-compose.yml`
**When** inspected
**Then** sensitive values are referenced as `${VAR_NAME}` from `.env` — no secrets hardcoded in `docker-compose.yml` or Dockerfiles

**Given** the server's `config.ts`
**When** a required environment variable is missing at startup
**Then** the process exits immediately with a descriptive error (fail-fast); never starts in an undefined state

**Test Scenarios:**

**Unit Tests (Vitest):**
- `config.test.ts`: missing required env var causes process to throw with a descriptive message; valid env produces a correctly typed config object

**Integration / Compose Tests:**
- `docker compose --profile test up -d`; assert test DB path differs from dev DB path via `docker compose exec server env | grep DB_PATH`
- Remove a required var from `.env`; assert `docker compose up` fails with a named error
- CI script diffs `.env.example` against variables referenced in `docker-compose.yml` — no undocumented variables

**E2E Tests (Playwright — CI):**
- `docker compose --profile test up -d`; run full Playwright suite against composed test stack; assert clean DB state at start of run (no stale data from previous runs)

## Epic 4: Quality Assurance

A developer/QA engineer has verified the application meets coverage, performance, accessibility, and security standards through systematic audits, with all findings documented and remediated.

### Story 4.1: Test Coverage Analysis & Gap Remediation

As a **developer**,
I want to measure and improve test coverage across the codebase,
So that at least 70% of meaningful code paths are verified by automated tests, with no critical paths untested.

**Acceptance Criteria:**

**Given** Vitest is configured with coverage reporting (`@vitest/coverage-v8` or `coverage-istanbul`)
**When** `npm run test:coverage` is run at the root
**Then** a coverage report is generated showing per-file line/branch/function coverage; the report is human-readable (text summary) and machine-readable (JSON/lcov for CI)

**Given** the coverage report
**When** reviewed
**Then** overall meaningful coverage is ≥ 70%; critical paths (taskRepo CRUD, error envelope, optimistic mutation lifecycle, Zod schema validation) are ≥ 90%

**Given** AI-assisted gap analysis of the coverage report
**When** gaps below threshold are identified
**Then** missing tests are written to close the gaps; trivial lines (type definitions, re-exports, `index.ts` barrel files) are excluded from the threshold via coverage config

**Given** CI
**When** `npm run test:coverage` runs
**Then** the pipeline fails if overall coverage drops below 70%; the threshold is enforced, not advisory

**Test Scenarios:**

**Unit / Coverage Run:**
- `npm run test:coverage` exits `0`; summary shows ≥ 70% lines/branches
- `server/src/repo/taskRepo.ts` coverage ≥ 90%
- `shared/src/task.ts` coverage ≥ 90%
- `web/src/hooks/useCreateTask.ts` (onMutate/onError/onSettled branches) coverage ≥ 90%
- Coverage report artifact uploaded in CI (e.g., `coverage/lcov.info`)

**Integration / CI Gate:**
- Coverage threshold configured in `vitest.config.ts` (`thresholds: { lines: 70, branches: 70 }`); CI fails on regression below threshold

### Story 4.2: Performance Testing & Optimization

As a **developer**,
I want to measure and document application performance,
So that the app meets the "feels instant" NFR1 standard and any regressions are caught early.

**Acceptance Criteria:**

**Given** the app is running (local or composed stack)
**When** Chrome DevTools MCP is used to profile the initial page load
**Then** findings are documented: LCP, TBT, bundle size, and any long tasks flagged; a `performance-report.md` is written to `_bmad-output/` with results and any recommended fixes applied or deferred with rationale

**Given** the Lighthouse CLI run against `http://localhost:3000`
**When** the Performance audit completes
**Then** Performance score is ≥ 85; findings below threshold are documented with remediation steps applied or explicitly deferred with rationale

**Given** the task list with 50+ tasks
**When** the user adds, completes, or edits a task
**Then** the optimistic update renders in < 100ms measured via Chrome DevTools Performance panel; no long tasks (> 50ms) on the main thread during routine interactions

**Given** the Vite production build
**When** bundle is analyzed (e.g., `rollup-plugin-visualizer`)
**Then** the main bundle is documented; any chunk > 100kb is identified and either split or justified

**Test Scenarios:**

**Performance Audit (Chrome DevTools MCP + Lighthouse CLI):**
- Lighthouse Performance score ≥ 85 on localhost production build
- LCP < 2.5s on simulated Fast 3G throttle
- No render-blocking resources identified
- Bundle analysis report shows no unexplained large chunks

**Playwright Performance Regression:**
- Seed 50 tasks via API; navigate to `/`; assert time-to-interactive < 2s
- Add a task; assert optimistic render < 100ms via `performance.now()` measurement

**Documentation:**
- `_bmad-output/performance-report.md`: Lighthouse score, LCP, bundle size, findings, remediations applied, deferred items with rationale

### Story 4.3: Accessibility Audit & WCAG AA Remediation

As a **user with assistive technology needs**,
I want the app to meet WCAG AA standards,
So that I can use the task app with a screen reader, keyboard only, or other assistive technology.

**Acceptance Criteria:**

**Given** the axe-core Playwright integration (`@axe-core/playwright`)
**When** the automated accessibility audit runs against all interactive states (empty, loaded, add form, inline edit, delete dialog)
**Then** zero critical or serious axe violations are reported; all violations are documented with remediation applied or deferred with justification

**Given** the Lighthouse Accessibility audit
**When** run against the app
**Then** Accessibility score is ≥ 90; any failures are documented and remediated

**Given** keyboard-only navigation
**When** a user tabs through the full app
**Then** focus order is logical (header input → Add button → task rows → row actions); no focus traps outside the delete Dialog; all interactive elements have a visible focus ring

**Given** a screen reader
**When** the task list is read
**Then** each task's completion state is announced correctly; icon-only buttons announce their `aria-label` ("Edit task", "Delete task"); the delete Dialog announces its heading and button labels on open

**Given** `prefers-reduced-motion`
**When** enabled
**Then** all CSS transitions are disabled; content appears without animation

**Test Scenarios:**

**Automated Accessibility Tests (Playwright + axe-core — `e2e/tests/accessibility.spec.ts`):**
- inject axe on `/` in empty state → assert 0 critical/serious violations
- inject axe after adding 3 tasks → assert 0 critical/serious violations
- inject axe with inline edit open → assert 0 violations
- inject axe with delete Dialog open → assert 0 violations
- Lighthouse Accessibility score ≥ 90 (Lighthouse CLI in CI)

**Manual / Documented Checks:**
- Keyboard navigation walkthrough: tab order correct, focus ring visible at each step
- Screen reader test: completed task announced as "checked", buttons announce labels
- Contrast ratios verified via Chrome DevTools Accessibility panel

**Documentation:**
- `_bmad-output/accessibility-report.md`: axe results, Lighthouse score, manual check outcomes, deferred items with WCAG criterion reference and justification

### Story 4.4: Security Review & Hardening

As a **developer**,
I want the codebase reviewed for common security vulnerabilities,
So that the app does not expose users or the server to XSS, injection, or other OWASP Top 10 risks.

**Acceptance Criteria:**

**Given** AI-assisted security review of the full codebase
**When** the review is complete
**Then** a `security-report.md` documents all findings by severity (Critical / High / Medium / Low / Info); Critical and High findings are remediated before the story closes; Medium findings have a remediation plan or documented acceptance

**Given** the Express backend
**When** reviewed
**Then** all SQL is via parameterized prepared statements; Zod validation runs before any DB write; JSON body size is limited; no raw error stack traces leak to the client

**Given** the React frontend
**When** reviewed
**Then** no `dangerouslySetInnerHTML` usage; user-supplied descriptions render as text nodes (not HTML); no hardcoded secrets in source; `VITE_*` env vars contain no secrets

**Given** HTTP headers
**When** the Express server responds
**Then** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` are set; no `Server` header exposes Express version

**Given** Docker images
**When** scanned (e.g., `docker scout` or `trivy`)
**Then** no Critical CVEs in base images; High CVEs documented with remediation or deferred with rationale; base images pin to a specific digest or minor version (not `latest`)

**Given** dependencies
**When** `npm audit` runs
**Then** zero Critical or High severity vulnerabilities; moderate vulnerabilities documented

**Test Scenarios:**

**Automated Security Checks (CI):**
- `npm audit --audit-level=high` exits `0` in all workspaces
- `docker scout cves` or `trivy image` — no Critical CVEs; results in report
- ESLint security plugin (`eslint-plugin-security`) runs in CI; zero errors

**Integration / Penetration Spot-Tests (supertest):**
- `POST /api/tasks` with `{ "description": "<script>alert(1)</script>" }`: saved as literal text; frontend renders as text node (verified via Playwright `innerText`)
- `DELETE /api/tasks/../../etc/passwd`: returns `404 NOT_FOUND`; no path traversal
- `POST /api/tasks` with a 10MB body: returns `413` (body-size limit enforced)
- `GET /api/tasks` response headers include `X-Content-Type-Options`, `X-Frame-Options`

**Documentation:**
- `_bmad-output/security-report.md`: findings table (severity, description, location, status), remediations applied, accepted risks with rationale, `npm audit` and image scan summaries

### Story 4.5: Developer README & Onboarding Guide

As a **new developer**,
I want a clear README that explains how to set up and run the project,
So that I can go from a fresh clone to a running app without guesswork.

**Acceptance Criteria:**

**Given** a developer clones the repository
**When** they read `README.md` at the project root
**Then** they find: prerequisites (Node.js version, Docker), one-command local setup (`npm install && npm run dev`), one-command Docker setup (`docker compose up`), how to run tests (`npm test`, `npm run test:e2e`), and project structure overview (`shared/`, `server/`, `web/`, `e2e/`)

**Given** the README section on local development
**When** the developer follows the steps exactly on a clean machine
**Then** the app is running and accessible with no additional configuration beyond copying `.env.example` to `.env`

**Given** the README section on Docker
**When** the developer follows the steps
**Then** `docker compose up` brings up the full stack as described in Story 3.3; the README cross-references Story 3.4's `.env.example` for environment configuration

**Given** the README
**When** reviewed
**Then** it includes a link to the `_bmad-output/` planning artifacts folder for architecture and design context; it documents the `npm run dev` concurrent startup behavior (Vite + Express via concurrently)

**Test Scenarios:**

**Manual Verification:**
- Fresh-clone walkthrough: follow README local-dev steps verbatim on a machine with only Node.js installed; assert app runs with zero additional steps
- Fresh-clone Docker walkthrough: follow README Docker steps verbatim; assert `docker compose up` succeeds and app is accessible at `http://localhost:3000`

**Documentation:**
- `README.md` committed to project root; covers prerequisites, local setup, Docker setup, test commands, and project structure
