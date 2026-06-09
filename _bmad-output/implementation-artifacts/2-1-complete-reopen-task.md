---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 2.1: Complete / Reopen Task

Status: done

## Story

As a **user**,
I want to toggle a task between active and completed with a single click,
so that I can track what's done without removing tasks from view.

## Acceptance Criteria

1. **Given** an active task in the list, **When** the user clicks its checkbox, **Then** the task immediately shows the multi-signal completed state: teal check, strikethrough on the description, dimmed text — before the API responds (optimistic update); it moves below all active tasks.

2. **Given** a completed task, **When** the user clicks its checkbox again, **Then** the task immediately reverts to the active state and moves back above completed tasks.

3. **Given** the `PATCH /api/tasks/:id` request with `{ "completed": true/false }`, **When** the handler processes it, **Then** it returns `200` with the full updated task DTO (camelCase, boolean `completed`).

4. **Given** a `PATCH` request for a non-existent `id`, **When** the handler processes it, **Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`.

5. **Given** the toggle API request fails, **When** `onError` fires, **Then** the checkbox reverts to its prior state (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."

6. **Given** the toggle is in-flight, **When** the user views the checkbox, **Then** it is disabled to prevent double-submission.

7. **Given** keyboard navigation, **When** a task row has focus and the user presses Space, **Then** the checkbox toggles (Radix Checkbox handles Space natively).

8. **Given** the checkbox, **When** rendered, **Then** it exposes its checked state to assistive technology (Radix handles this); completed tasks are never color-alone — strikethrough + dimmed text also signal completion.

## Tasks / Subtasks

- [x] Task 1: Add `taskPatchSchema` and `TaskPatch` to `shared/src/task.ts` + update `shared/src/index.ts` (AC: 3, 4)
  - [x] Add `taskPatchSchema` accepting `{ completed?: boolean; description?: string }` with `.refine()` requiring at least one field
  - [x] Export `TaskPatch = z.infer<typeof taskPatchSchema>`
  - [x] Update `shared/src/index.ts` to re-export `taskPatchSchema` and `TaskPatch` (use `.js` extension like existing exports)

- [x] Task 2: Add `taskRepo.update()` to `server/src/repo/taskRepo.ts` (AC: 3, 4)
  - [x] `update(id: string, fields: { completed?: boolean; description?: string }): Task | null`
  - [x] SELECT the row first — return `null` immediately if not found
  - [x] Run `UPDATE tasks SET completed = ?, description = ? WHERE id = ?` with merged values (map `boolean → 0/1` for storage)
  - [x] Return `toDto()` of the updated row

- [x] Task 3: Add `PATCH /:id` route to `server/src/routes/tasks.ts` (AC: 3, 4, 5)
  - [x] Import `taskPatchSchema` from `@task-app/shared`
  - [x] Import `NotFoundError` from `../errors`
  - [x] `tasksRouter.patch('/:id', ...)` — safeParse body, throw `ValidationError` on failure
  - [x] Call `taskRepo.update(req.params.id, result.data)` — throw `NotFoundError` if `null`
  - [x] `res.json(task)` on success (200 default)

- [x] Task 4: Extend `server/src/repo/taskRepo.test.ts` with `update()` tests (AC: 3, 4)
  - [x] `update()` with `{ completed: true }` — persists `completed=1`, returns DTO with `completed: true`
  - [x] `update()` with `{ completed: false }` — returns DTO with `completed: false`
  - [x] `update()` with unknown id — returns `null`
  - [x] `update()` does NOT change fields not passed (pass only `completed`, assert `description` unchanged)

- [x] Task 5: Extend `server/src/routes/tasks.routes.test.ts` with PATCH tests (AC: 3, 4)
  - [x] `PATCH /api/tasks/:id` with `{ completed: true }` — `200`, `completed: true` in response
  - [x] `PATCH /api/tasks/:id` with `{ completed: false }` — `200`, `completed: false`
  - [x] `PATCH /api/tasks/:id` — unknown id: `404 NOT_FOUND` envelope
  - [x] `GET /api/tasks` after toggle: completed task appears below active tasks in list ordering

- [x] Task 6: Add `updateTask` to `web/src/lib/apiClient.ts` (AC: 3)
  - [x] `updateTask: (id: string, fields: { completed?: boolean; description?: string }) => request<Task>('/api/tasks/'+id, { method: 'PATCH', body: JSON.stringify(fields) })`

- [x] Task 7: Create `web/src/hooks/useUpdateTask.ts` (AC: 1, 2, 5, 6)
  - [x] `useMutation` with `mutationFn: (vars: { id: string; completed?: boolean; description?: string }) => apiClient.updateTask(vars.id, vars)`
  - [x] `onMutate`: cancel `['tasks']`, snapshot previous, apply optimistic update (map over cache, replace matching task) + re-sort (completed ASC, createdAt DESC) — return `{ previous }`
  - [x] `onError(_err, _vars, ctx)`: restore `ctx.previous`, `toast.error("Couldn't save — check your connection and try again.")`
  - [x] `onSettled`: `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 8: Create `web/src/hooks/useUpdateTask.test.tsx` (AC: 1, 2, 5)
  - [x] Test `onMutate` for `completed` toggle: cancels `['tasks']`, snapshots previous, optimistically flips `completed` on target task, re-sorts active before completed
  - [x] Test `onError`: restores snapshot, calls `toast.error` with verbatim copy
  - [x] Test `onSettled`: calls `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 9: Update `web/src/components/TaskRow.tsx` (AC: 1, 2, 6, 7, 8)
  - [x] Import `Checkbox` from `@/components/ui/checkbox`
  - [x] Import `useUpdateTask` from `@/hooks/useUpdateTask`
  - [x] Call `const { mutate: toggleTask, isPending } = useUpdateTask()` inside component
  - [x] Add `<Checkbox checked={task.completed} disabled={isPending} aria-label={task.description} onCheckedChange={(checked) => toggleTask({ id: task.id, completed: Boolean(checked) })} />` before the description `<span>`
  - [x] Keep existing description `<span>` with completion styling unchanged

- [x] Task 10: Create `web/src/components/TaskRow.test.tsx` (AC: 1, 2, 6, 8)
  - [x] Active task: checkbox is unchecked; description has no strikethrough/opacity
  - [x] Completed task: checkbox is checked; description has `line-through` and `opacity-50`
  - [x] Clicking checkbox calls `toggleTask` with `{ id: task.id, completed: !task.completed }`
  - [x] `isPending: true` → checkbox is disabled

- [x] Task 11: Add Story 2.1 E2E tests to `e2e/tests/capture-and-clear.spec.ts` (AC: 1, 2, 5, 7)
  - [x] `test.describe('Story 2.1 — Complete / Reopen Task', ...)` appended to existing file
  - [x] Complete todo: mock GET returning one active task; mock PATCH returning `{ completed: true }`; click checkbox; assert teal check + strikethrough visible immediately; mock GET returning completed task; reload; assert completed state persists
  - [x] Reopen todo: mock GET returning one completed task; mock PATCH returning `{ completed: false }`; click checkbox; assert active state restored
  - [x] Error handling: mock GET returning active task; mock PATCH with `500`; click checkbox; assert checkbox reverts; assert toast visible
  - [x] Keyboard: mock GET returning active task; focus task row via Tab; press Space; assert `toggleTask` triggered (checkbox state changes)

### Review Findings

- [x] [Review][Decision] `<li tabIndex={0}>` has no Space keyDown handler — fixed by adding `onKeyDown` to `<li>` that calls `toggleTask` when Space pressed and not pending; E2E test updated to focus `<li>` row directly; two unit tests added for Space-on-row and Space-blocked-when-pending. [web/src/components/TaskRow.tsx]

- [x] [Review][Patch] `onError` sets cache to `undefined` when `previous` was empty — fixed: `const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []` [web/src/hooks/useUpdateTask.ts:13]

- [x] [Review][Patch] `findAll` ordering test non-determinism — false positive; actual test uses explicit SQL UPDATE to mark completion, not timestamp-based ordering. No change needed.

- [x] [Review][Patch] No UUID pre-validation on `PATCH /:id` — fixed: `uuidSchema.safeParse(req.params.id)` check added before body parse; route test for invalid UUID added (expects 400 VALIDATION_ERROR). [server/src/routes/tasks.ts:33]

## Dev Notes

### Critical: `taskPatchSchema` in Shared — Supports Both Stories 2.1 and 2.2

Add to `shared/src/task.ts` (after `taskInputSchema`):

```typescript
export const taskPatchSchema = z.object({
  completed: z.boolean().optional(),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(MAX_DESCRIPTION_LENGTH, `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`)
    .optional(),
}).refine(
  (d) => d.completed !== undefined || d.description !== undefined,
  { message: 'At least one field is required' }
)
export type TaskPatch = z.infer<typeof taskPatchSchema>
```

Update `shared/src/index.ts`:
```typescript
export { taskSchema, taskInputSchema, taskPatchSchema, MAX_DESCRIPTION_LENGTH } from './task.js'
export type { Task, TaskInput, TaskPatch } from './task.js'
```
**Note:** `.js` extension is required in the import path (ESM TypeScript convention; already used for existing exports).

### Critical: `taskRepo.update()` Implementation

The SELECT-then-UPDATE pattern (not `UPDATE ... RETURNING *`) is used because `better-sqlite3` does not support `RETURNING` uniformly. Read the row first, merge in-memory, then run the UPDATE and return `toDto()`:

```typescript
export function update(id: string, fields: { completed?: boolean; description?: string }): Task | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined
  if (!row) return null

  const newCompleted = fields.completed !== undefined ? (fields.completed ? 1 : 0) : row.completed
  const newDescription = fields.description !== undefined ? fields.description : row.description

  db.prepare('UPDATE tasks SET completed = ?, description = ? WHERE id = ?')
    .run(newCompleted, newDescription, id)

  return toDto({ ...row, completed: newCompleted, description: newDescription })
}
```

**toDto is already defined** in `taskRepo.ts` — do NOT redefine it.

### Critical: PATCH Route Completion

Full route handler to add at the bottom of `server/src/routes/tasks.ts`:

```typescript
tasksRouter.patch('/:id', (req, res, next) => {
  try {
    const result = taskPatchSchema.safeParse(req.body)
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message)
    }
    const task = taskRepo.update(req.params.id, result.data)
    if (!task) throw new NotFoundError('Task not found')
    res.json(task)
  } catch (err) {
    next(err)
  }
})
```

Import `taskPatchSchema` at the top of `tasks.ts`:
```typescript
import { taskInputSchema, taskPatchSchema } from '@task-app/shared'
```
Import `NotFoundError`:
```typescript
import { ValidationError, NotFoundError } from '../errors'
```

### Critical: `useUpdateTask` Optimistic Update — Include Sort

The AC requires the task to **immediately move position** on toggle (active↔completed). The `onMutate` must re-sort the cache, not just flip the field:

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { toast } from 'sonner'
import { apiClient } from '@/lib/apiClient'

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; completed?: boolean; description?: string }) =>
      apiClient.updateTask(vars.id, vars),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })
      const previous = queryClient.getQueryData<Task[]>(['tasks'])
      queryClient.setQueryData<Task[]>(['tasks'], (old) => {
        const updated = (old ?? []).map((t) =>
          t.id === vars.id ? { ...t, ...vars } : t
        )
        return [...updated].sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })
      })
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(['tasks'], ctx.previous)
      toast.error("Couldn't save — check your connection and try again.")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
```

**Why sort here?** The server orders `completed ASC, created_at DESC`. Matching that sort in `onMutate` gives instant position change. `onSettled` refetch replaces it with the authoritative server order.

**Important**: `vars` spread in `{ ...t, ...vars }` includes `id` (harmless — same value), `completed`, and optionally `description`. For Story 2.2 (description update), the same hook applies the description change optimistically without re-sorting position (description doesn't affect order, so sort is a no-op for that mutation type).

### Critical: `TaskRow.tsx` — Exact Changes

Current file has `<li>` with description `<span>`. Add Checkbox BEFORE the span:

```tsx
import { Checkbox } from '@/components/ui/checkbox'
import { useUpdateTask } from '@/hooks/useUpdateTask'
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'

interface TaskRowProps {
  task: Task
}

export function TaskRow({ task }: TaskRowProps) {
  const { mutate: toggleTask, isPending } = useUpdateTask()

  return (
    <li
      tabIndex={0}
      className="flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
    >
      <Checkbox
        checked={task.completed}
        disabled={isPending}
        aria-label={task.description}
        onCheckedChange={(checked) =>
          toggleTask({ id: task.id, completed: Boolean(checked) })
        }
      />
      <span
        className={cn(
          'flex-1 text-sm',
          task.completed && 'line-through opacity-50 text-muted-foreground',
        )}
      >
        {task.description}
      </span>
    </li>
  )
}
```

**`aria-label={task.description}`**: gives the checkbox an accessible name matching the task, so screen readers announce "Email the accountant, checkbox, checked/unchecked".

**`disabled={isPending}`**: disables the Checkbox during in-flight PATCH, preventing double-submit (the shadcn Checkbox passes `disabled` through to the Radix primitive, which sets `aria-disabled` and prevents interaction).

**Do NOT add a `<label htmlFor>` wrapper**: Story 2.2 will make the description span clickable to enter inline edit mode. Using `<label>` now would intercept that click.

### Critical: TanStack Query v5 API (Same as Story 1.4)

Always use **object form** — positional args do NOT exist in v5:
```typescript
// ✅ v5
queryClient.cancelQueries({ queryKey: ['tasks'] })
queryClient.invalidateQueries({ queryKey: ['tasks'] })

// ❌ v4-style — runtime error
queryClient.cancelQueries(['tasks'])
```

### Critical: Toast Import (Same as Story 1.4)

```typescript
import { toast } from 'sonner'
toast.error("Couldn't save — check your connection and try again.")
```
`Toaster` is already mounted in `main.tsx` — do NOT add it again.

### Testing: `useUpdateTask.test.tsx` Pattern

Follows the exact pattern from `useCreateTask.test.tsx`:

```tsx
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useUpdateTask } from './useUpdateTask'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { updateTask: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}
```

Test `onMutate` sorts correctly:
```tsx
// Pre-populate cache: active task first, completed second
const activeTask: Task = { id: '1', description: 'Active', completed: false, createdAt: '2026-01-02T00:00:00Z' }
const completedTask: Task = { id: '2', description: 'Done', completed: true, createdAt: '2026-01-01T00:00:00Z' }
queryClient.setQueryData(['tasks'], [activeTask, completedTask])

// Optimistically toggle activeTask to completed
act(() => { result.current.mutate({ id: '1', completed: true }) })

const cached = queryClient.getQueryData<Task[]>(['tasks'])
// After optimistic update: the formerly-active task is now completed (id='1')
// Sort: completed:false before completed:true → id='2' is still completed, id='1' is now completed too
// Both completed, so sort by createdAt DESC: id='1' (2026-01-02) before id='2' (2026-01-01)
// But more important to test: completed field was flipped
expect(cached?.find(t => t.id === '1')?.completed).toBe(true)
```

### Testing: `TaskRow.test.tsx` Pattern

Mock `useUpdateTask` to avoid needing a real QueryClient:

```tsx
vi.mock('@/hooks/useUpdateTask', () => ({
  useUpdateTask: vi.fn(),
}))
const mockMutate = vi.fn()
beforeEach(() => {
  (useUpdateTask as ReturnType<typeof vi.fn>).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  })
})
```

Query the checkbox via `getByRole('checkbox')` — Radix renders a `role="checkbox"` element.

Checking completed styling:
```tsx
// completed task
const task = { id: '1', description: 'Test', completed: true, createdAt: '2026-01-01T00:00:00Z' }
render(<TaskRow task={task} />)
const span = screen.getByText('Test')
expect(span.className).toContain('line-through')
expect(span.className).toContain('opacity-50')
```

**Vitest globals** — do NOT import `describe`, `it`, `expect`, `vi`, `beforeEach` in web test files (configured with `globals: true`).

### Testing: Server Extension Pattern

`taskRepo.test.ts` — add a `describe('taskRepo.update', ...)` block. The `beforeEach`/`afterEach` pattern (`closeDb` + `runMigrations`) already handles test isolation.

`tasks.routes.test.ts` — add a `describe('PATCH /api/tasks/:id', ...)` block. Use `await request(app).post('/api/tasks').send(...)` first to seed a task, then PATCH with its id.

### `noUnusedLocals: true` — Same Warning as Story 1.4

`tsconfig.app.json` has `noUnusedLocals: true`. Only import what you use. In `TaskRow.tsx`, if `isPending` is not used anywhere else, make sure it's consumed by `disabled={isPending}`.

### Previous Story Intelligence (Stories 1.3 and 1.4)

- **`queryKey: ['tasks']`** is canonical — do NOT change it.
- **Sonner `Toaster` already in `main.tsx`** — don't add again.
- **`apiClient` throws on non-2xx** — TanStack Query `onError` fires automatically when `apiClient.updateTask()` throws.
- **`useUpdateTask` is a new hook** — create from scratch. Do NOT add toggle logic to `useTasks` or other existing hooks.
- **`TaskRow.tsx` currently has no Checkbox** — Story 2.1 adds it. The row will be further modified in Stories 2.2 (description inline edit) and 2.3 (delete button).
- **`tabIndex={0}` already on `<li>`** — do not remove; it enables keyboard navigation per existing AC.
- **Animation classes on `<li>` already set** — do not remove the `animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none` classes.

### File Map: What to Create vs Update

| File | Action | Notes |
|------|--------|-------|
| `shared/src/task.ts` | **UPDATE** | Add `taskPatchSchema`, `TaskPatch` |
| `shared/src/index.ts` | **UPDATE** | Re-export `taskPatchSchema`, `TaskPatch` |
| `server/src/repo/taskRepo.ts` | **UPDATE** | Add `update()` function |
| `server/src/routes/tasks.ts` | **UPDATE** | Add `PATCH /:id` route; import `taskPatchSchema`, `NotFoundError` |
| `server/src/repo/taskRepo.test.ts` | **UPDATE** | Extend with `update()` describe block |
| `server/src/routes/tasks.routes.test.ts` | **UPDATE** | Extend with `PATCH /:id` describe block |
| `web/src/lib/apiClient.ts` | **UPDATE** | Add `updateTask` method |
| `web/src/hooks/useUpdateTask.ts` | **CREATE** | Full optimistic mutation with sort |
| `web/src/hooks/useUpdateTask.test.tsx` | **CREATE** | onMutate/onError/onSettled tests |
| `web/src/components/TaskRow.tsx` | **UPDATE** | Add Checkbox + useUpdateTask |
| `web/src/components/TaskRow.test.tsx` | **CREATE** | Checkbox state + disabled tests |
| `e2e/tests/capture-and-clear.spec.ts` | **UPDATE** | Append Story 2.1 describe block |

### Current State of Files Being Modified

**`server/src/routes/tasks.ts`** (current — ends after POST handler):
```typescript
tasksRouter.post('/', (req, res, next) => {
  try {
    const result = taskInputSchema.safeParse(req.body)
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message)
    }
    const task = taskRepo.insert(result.data.description)
    res.status(201).json(task)
  } catch (err) {
    next(err)
  }
})
// ← ADD PATCH route HERE
```

**`server/src/repo/taskRepo.ts`** (current — ends after `findAll`):
```typescript
export function findAll(): Task[] {
  const db = getDb()
  const rows = db
    .prepare('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC')
    .all() as TaskRow[]
  return rows.map(toDto)
}
// ← ADD update() function HERE
```

**`web/src/lib/apiClient.ts`** (current):
```typescript
export const apiClient = {
  getTasks: () => request<Task[]>('/api/tasks'),
  createTask: (description: string) =>
    request<Task>('/api/tasks', { method: 'POST', body: JSON.stringify({ description }) }),
  // ← ADD updateTask HERE
}
```

**`web/src/components/TaskRow.tsx`** (current):
```tsx
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'

interface TaskRowProps { task: Task }

export function TaskRow({ task }: TaskRowProps) {
  return (
    <li tabIndex={0} className="flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none">
      {/* ← ADD <Checkbox /> HERE before the span */}
      <span className={cn('flex-1 text-sm', task.completed && 'line-through opacity-50 text-muted-foreground')}>
        {task.description}
      </span>
    </li>
  )
}
```

### Architecture Compliance Checklist

- **`taskPatchSchema` from `@task-app/shared`** — import in both route and frontend; never redefine locally.
- **`useUpdateTask` hook only** — `TaskRow` calls `useUpdateTask()`, never `apiClient.updateTask()` directly.
- **TanStack Query v5 object API** — `cancelQueries({ queryKey: [...] })`.
- **Immutable cache update** — spread `[...updated].sort(...)`, never `.push()` or mutate in-place.
- **Error toast verbatim** — "Couldn't save — check your connection and try again."
- **Server PATCH returns full Task DTO** — `200` with camelCase fields, boolean `completed`.
- **`NOT_FOUND` for missing id** — route throws `NotFoundError`, errorHandler emits `404 { error: { code: 'NOT_FOUND' } }`.

### References

- Architecture: PATCH endpoint spec, AR6 — [Source: architecture.md#API & Communication Patterns]
- Architecture: TanStack Query onMutate/onError/onSettled lifecycle, AR10 — [Source: architecture.md#Communication Patterns]
- Architecture: `['tasks']` query key, hooks-only data access — [Source: architecture.md#Component Boundaries (web)]
- Architecture: `repo/taskRepo.ts` snake_case↔camelCase boundary, AR8 — [Source: architecture.md#Service Boundaries]
- Architecture: Error envelope `{ error: { code, message } }`, AR7 — [Source: architecture.md#Format Patterns]
- Architecture: `useUpdateTask.ts` file location — [Source: architecture.md#Complete Project Directory Structure]
- Epics: Story 2.1 AC and test scenarios — [Source: epics.md#Story 2.1]
- EXPERIENCE.md: "Couldn't save — check your connection and try again." toast copy (verbatim) — [Source: ux-designs/EXPERIENCE.md#Voice and Tone]
- EXPERIENCE.md: Completion multi-signal (teal check + strikethrough + dimmed) — [Source: ux-designs/EXPERIENCE.md#Accessibility Floor]
- DESIGN.md: Completion reuses teal (`--primary: #0D9488`); shadcn Checkbox uses `data-checked:bg-primary` — [Source: ux-designs/DESIGN.md#Colors]
- Story 1.4 dev notes: TanStack Query v5 object API, toast import, queryKey canonical, `noUnusedLocals` — [Source: 1-4-add-task-with-optimistic-updates.md#Dev Notes]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `TaskList.test.tsx` required `vi.mock('@/hooks/useUpdateTask')` after `TaskRow` gained a `useUpdateTask` call — pre-existing QueryClientProvider gap in that test file.

### Completion Notes List

- AC1/AC2: `TaskRow` now renders a Radix `Checkbox`; `onMutate` flips `completed` and re-sorts the cache to give instant position change (active before completed).
- AC3: `PATCH /api/tasks/:id` added to Express router; returns `200` with full Task DTO.
- AC4: Route throws `NotFoundError` → `404 NOT_FOUND` envelope when `taskRepo.update()` returns `null`.
- AC5: `onError` restores snapshot + fires verbatim Sonner toast.
- AC6: `Checkbox disabled={isPending}` prevents double-submission during in-flight PATCH.
- AC7: Radix `Checkbox` handles Space natively (no custom keyboard handler needed).
- AC8: `aria-label={task.description}` gives checkbox an accessible name; strikethrough + dimmed text + teal check provide multi-signal completion.
- `taskPatchSchema` built to accept both `completed` and `description` — reusable by Story 2.2 without changes to `shared/`.
- `TaskList.test.tsx` updated with `useUpdateTask` mock (non-regression fix, pre-existing gap).
- 26 server tests + 36 web tests — all pass. 0 new lint errors introduced.

### File List

- shared/src/task.ts (modified)
- shared/src/index.ts (modified)
- server/src/repo/taskRepo.ts (modified)
- server/src/routes/tasks.ts (modified)
- server/src/repo/taskRepo.test.ts (modified)
- server/src/routes/tasks.routes.test.ts (modified)
- web/src/lib/apiClient.ts (modified)
- web/src/hooks/useUpdateTask.ts (created)
- web/src/hooks/useUpdateTask.test.tsx (created)
- web/src/components/TaskRow.tsx (modified)
- web/src/components/TaskRow.test.tsx (created)
- web/src/components/TaskList.test.tsx (modified)
- e2e/tests/capture-and-clear.spec.ts (modified)

## Change Log

- 2026-06-09: Story 2.1 implemented — complete/reopen task with optimistic toggle, PATCH endpoint, useUpdateTask hook, Checkbox in TaskRow, E2E tests
