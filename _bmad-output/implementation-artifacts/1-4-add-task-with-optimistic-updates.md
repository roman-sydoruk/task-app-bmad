---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 1.4: Add Task with Optimistic Updates

Status: done

## Story

As a **user**,
I want to type a task description and add it to my list instantly,
so that capturing a thought feels immediate and I can keep adding without waiting.

## Acceptance Criteria

1. **Given** the header area, **When** the user views the page, **Then** an input with placeholder "Add a task…" and an Add button are visible; both have a visible focus ring and are keyboard-accessible via Tab.

2. **Given** the user types a description and presses Enter or clicks Add, **When** the mutation fires, **Then** the task appears at the top of the active group immediately (before the API responds); the input clears and focus returns to it for rapid entry.

3. **Given** the user submits an empty or whitespace-only description, **When** client-side validation runs, **Then** the request is never sent; an inline validation message is shown; the input retains focus.

4. **Given** the user submits a description longer than 500 characters, **When** client-side validation runs, **Then** the request is never sent; an inline character-limit message is shown.

5. **Given** the optimistic task is in the list and the API responds with `201`, **When** `onSettled` fires, **Then** `invalidateQueries(['tasks'])` reconciles the list; the task remains visible with its server-assigned `id` and `createdAt`.

6. **Given** the API request fails (network error or 5xx), **When** `onError` fires, **Then** the optimistic task is removed (cache rolled back to snapshot); a Sonner toast displays "Couldn't save — check your connection and try again."; the user's typed text is restored to the input field.

7. **Given** an add request is in-flight, **When** the user views the Add button, **Then** it is disabled and shows a spinner; double-submission is impossible.

8. **Given** a successful add, **When** the user views the task list, **Then** the new task appears above any existing active tasks (newest-first within active group); completed tasks remain below.

9. **Given** keyboard navigation, **When** the user presses Enter in the input, **Then** the task is submitted; Tab order follows: input → Add button → first task row.

10. **Given** `prefers-reduced-motion` is enabled, **When** a new task row animates in, **Then** the transition is disabled; the task appears immediately without animation.

## Tasks / Subtasks

- [x] Task 1: Add `createTask` to `apiClient.ts` (AC: 2, 6, 7)
  - [x] Add `createTask: (description: string) => request<Task>('/api/tasks', { method: 'POST', body: JSON.stringify({ description }) })` to the `apiClient` object

- [x] Task 2: Create `web/src/hooks/useCreateTask.ts` (AC: 2, 5, 6, 7, 8)
  - [x] `useMutation` with `mutationFn: (description: string) => apiClient.createTask(description)`
  - [x] `onMutate`: `cancelQueries({ queryKey: ['tasks'] })`, snapshot `previous`, prepend temp task (`crypto.randomUUID()`, `completed: false`, `new Date().toISOString()`), return `{ previous, description }`
  - [x] `onError(_err, _vars, ctx)`: `setQueryData(['tasks'], ctx?.previous ?? [])`, `toast.error("Couldn't save — check your connection and try again.")`
  - [x] `onSettled`: `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 3: Create `web/src/hooks/useCreateTask.test.tsx` (AC: 2, 5, 6)
  - [x] Test `onMutate`: cancels `['tasks']` queries, snapshots previous cache, applies optimistic item with temp UUID and correct description
  - [x] Test `onError`: restores snapshot data, calls `toast.error` with correct copy
  - [x] Test `onSettled`: calls `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 4: Create `web/src/components/AddTaskForm.tsx` (AC: 1, 2, 3, 4, 6, 7, 9)
  - [x] `useForm<TaskInput>({ resolver: zodResolver(taskInputSchema), defaultValues: { description: '' } })`
  - [x] In `onSubmit`: save `description`, call `form.reset()`, then `form.setFocus('description')`, then `mutation.mutate(description, { onError: () => form.setValue('description', description) })`
  - [x] Render shadcn `Form` > `FormField` > `FormItem` > `FormControl` + `FormMessage` for inline validation display
  - [x] `Input` with `placeholder="Add a task…"`, `autoFocus` on mount
  - [x] `Button type="submit"` disabled while `mutation.isPending`; show `<Loader2 className="h-4 w-4 animate-spin" />` instead of "Add" text when pending
  - [x] `FormLabel className="sr-only"` for accessibility — visually hidden but read by screen readers

- [x] Task 5: Create `web/src/components/AddTaskForm.test.tsx` (AC: 1, 3, 4, 6, 7)
  - [x] Empty submit → shows validation message; `mutation.mutate` not called
  - [x] Whitespace-only submit → shows validation message; `mutation.mutate` not called
  - [x] Valid submit → `mutation.mutate` called with trimmed description (taskInputSchema trims)
  - [x] Input clears and is re-focused after valid submit (confirm value is `''` after submit)
  - [x] Add button disabled while `isPending` mock; shows spinner accessible label

- [x] Task 6: Update `web/src/App.tsx` (AC: 1, 9)
  - [x] Import `AddTaskForm` from `@/components/AddTaskForm`
  - [x] Replace `{/* AddTaskForm renders here — Story 1.4 */}` with `<AddTaskForm />`

- [x] Task 7: Update `web/src/components/TaskRow.tsx` (AC: 10)
  - [x] Add `animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none` to the `<li>` className (requires `tw-animate-css` which is already installed)

- [x] Task 8: Add Story 1.4 E2E tests to `e2e/tests/capture-and-clear.spec.ts` (AC: 2, 3, 5, 6, 8)
  - [x] New `test.describe('Story 1.4 — Add Task with Optimistic Updates', ...)` block appended to existing file
  - [x] KF-1: mock GET → `[]`, type "Email the accountant", press Enter, assert task at top, input cleared and focused; mock GET after reload → task in list, assert still visible
  - [x] Empty state → first task: assert empty state gone after add
  - [x] Rapid entry: add 3 tasks, assert newest-first order in list
  - [x] Error — network failure: intercept `POST /api/tasks` with `{ abort: true }`; assert optimistic task disappears; assert toast "Couldn't save…" visible; assert input restored with typed text
  - [x] KF-2 — 500 response: intercept `POST /api/tasks` with `500`; assert rollback; assert toast; assert subsequent add still works

### Review Findings (AI)

- [x] [Review][Decision] Race condition — Resolved: per-item rollback via `tempId`; `onError` filters only the failed item from cache, concurrent mutations unaffected.
- [x] [Review][Decision] Task rows not keyboard-focusable — Resolved: added `tabIndex={0}` to `<li>` in `TaskRow.tsx`.
- [x] [Review][Patch] `onError` clears cache to `[]` when `onMutate` throws — Fixed: `if (ctx)` guard before `setQueryData` [`useCreateTask.ts`]
- [x] [Review][Patch] Test button query `/add/i` fails when `isPending` — Fixed: query now uses `name: /adding/i` [`AddTaskForm.test.tsx`]
- [x] [Review][Patch] `form.setValue` overwrites new text typed during in-flight request — Fixed: guarded with `if (!form.getValues('description'))` [`AddTaskForm.tsx`]
- [x] [Review][Defer] No E2E test for AC3/AC4 validation (empty, whitespace, 500-char) — unit tests in `AddTaskForm.test.tsx` provide coverage; E2E scope was explicitly defined in story Task 8 — deferred, pre-existing
- [x] [Review][Defer] `crypto.randomUUID()` no polyfill — unavailable in insecure contexts / older WebViews; no fallback — deferred, pre-existing
- [x] [Review][Defer] `request()` success path no `.catch()` on `res.json()` — non-JSON or empty 2xx body throws uncaught rejection; pre-existing in `apiClient.ts` — deferred, pre-existing
- [x] [Review][Defer] No auth/CSRF header on POST mutations — pre-existing architecture decision — deferred, pre-existing
- [x] [Review][Defer] Task row description has no text truncation — very long descriptions overflow layout — deferred, out of scope for this story

## Dev Notes

### Critical: Form Reset + Refocus Pattern

The description-restore-on-error pattern is the trickiest part. The sequence in `AddTaskForm.onSubmit`:
```typescript
function onSubmit(data: TaskInput) {
  const { description } = data   // save before reset
  form.reset()                   // clear input optimistically
  form.setFocus('description')   // refocus for rapid entry
  mutation.mutate(description, {
    onError: () => form.setValue('description', description),  // restore on failure
  })
}
```
Do NOT reset after the API call — the optimistic reset happens synchronously, before `mutation.mutate` resolves.

### Critical: Immutable Cache Update in `onMutate`

Use spread — NEVER mutate the cached array in place:
```typescript
const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []
const tempTask: Task = {
  id: crypto.randomUUID(),
  description,
  completed: false,
  createdAt: new Date().toISOString(),
}
queryClient.setQueryData<Task[]>(['tasks'], [tempTask, ...previous])
```
The temp UUID is replaced when `onSettled` calls `invalidateQueries` (server assigns the real UUID on the 201 response).

### Critical: TanStack Query v5 API

Always use the **object form** — v4 positional args do NOT exist in v5:
```typescript
// v5 ✅
queryClient.cancelQueries({ queryKey: ['tasks'] })
queryClient.invalidateQueries({ queryKey: ['tasks'] })

// v4 ❌ — will error at runtime
queryClient.cancelQueries(['tasks'])
```

### Critical: Toast Import

`toast` is from `sonner`, not from any shadcn wrapper:
```typescript
import { toast } from 'sonner'
toast.error("Couldn't save — check your connection and try again.")
```
`Toaster` is already mounted in `main.tsx` — do NOT add it again.

### Critical: `taskInputSchema` Trims

`taskInputSchema` in `@task-app/shared` uses `.trim()`. Client-side validation via `zodResolver(taskInputSchema)` will reject whitespace-only descriptions and auto-trim valid ones before `mutation.mutate`. Do NOT add manual `.trim()` in `onSubmit`.

### Critical: Lucide Icons

Import spinner from `lucide-react` (already in `web/package.json`):
```typescript
import { Loader2 } from 'lucide-react'
// Usage:
<Loader2 className="h-4 w-4 animate-spin" />
```

### `tw-animate-css` for Row Animation

`tw-animate-css` is installed and provides `animate-in`, `fade-in-0`, `slide-in-from-top-2`, `duration-200`. Apply to the `<li>` in `TaskRow.tsx`. For `prefers-reduced-motion`, Tailwind's `motion-reduce:` modifier wraps `animate-none`.

### web is ESM (`"type": "module"`)

`web/package.json` has `"type": "module"`. Vite handles all transforms. Use `import`/`export` syntax. No `require()`.

### Vitest Globals — No Imports Needed

`vite.config.ts` sets `globals: true`. Do NOT import `describe`, `it`, `expect`, `vi`, `beforeEach` in web test files — they are globally available.

### `@hookform/resolvers` is v5

Already installed as `^5.4.0`. Import path:
```typescript
import { zodResolver } from '@hookform/resolvers/zod'
```

### File Map: What to Create vs Update

| File | Action | Notes |
|------|--------|-------|
| `web/src/lib/apiClient.ts` | **UPDATE** | Add `createTask` method |
| `web/src/hooks/useCreateTask.ts` | **CREATE** | Full optimistic mutation hook |
| `web/src/hooks/useCreateTask.test.ts` | **CREATE** | Unit tests for mutation lifecycle |
| `web/src/components/AddTaskForm.tsx` | **CREATE** | Form with optimistic-reset pattern |
| `web/src/components/AddTaskForm.test.tsx` | **CREATE** | Component tests |
| `web/src/App.tsx` | **UPDATE** | Replace comment with `<AddTaskForm />` |
| `web/src/components/TaskRow.tsx` | **UPDATE** | Add row animation with motion-reduce |
| `e2e/tests/capture-and-clear.spec.ts` | **UPDATE** | Append Story 1.4 describe block |

### Exact Current State of Files Being Modified

**`web/src/lib/apiClient.ts`** (current):
```typescript
import type { Task } from '@task-app/shared'

export class ApiError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const hasBody = init?.body !== undefined && init.body !== null
  const res = await fetch(path, { ...init, headers: { ...(hasBody && { 'Content-Type': 'application/json' }), ...init?.headers } })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const code = body?.error?.code ?? 'INTERNAL_ERROR'
    const message = body?.error?.message ?? 'An unexpected error occurred'
    throw new ApiError(code, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const apiClient = {
  getTasks: () => request<Task[]>('/api/tasks'),
  // ADD: createTask here
}
```

**`web/src/App.tsx`** (current):
```typescript
import { TaskList } from '@/components/TaskList'
function App() {
  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-xl px-4 py-8">
        <header className="mb-6 space-y-4">
          <h1 className="text-2xl font-semibold text-foreground">Todo</h1>
          {/* AddTaskForm renders here — Story 1.4 */}  ← REPLACE THIS
        </header>
        <TaskList />
      </main>
    </div>
  )
}
```

**`web/src/components/TaskRow.tsx`** (current):
```typescript
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'
interface TaskRowProps { task: Task }
export function TaskRow({ task }: TaskRowProps) {
  return (
    <li className="flex items-center gap-3 py-4 border-b border-border last:border-b-0">
      {/* ADD animation classes to this <li> */}
      <span className={cn('flex-1 text-sm', task.completed && 'line-through opacity-50 text-muted-foreground')}>
        {task.description}
      </span>
    </li>
  )
}
```

### Shadcn Components Available

Already installed under `web/src/components/ui/`:
- `button.tsx` — `Button` component
- `input.tsx` — `Input` component
- `form.tsx` — `Form`, `FormField`, `FormItem`, `FormControl`, `FormLabel`, `FormMessage`
- `sonner.tsx` — `Toaster` (already mounted in `main.tsx`)

Import pattern:
```typescript
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
```

### Previous Story Intelligence (Story 1.3)

- **`queryKey: ['tasks']`** is canonical across the app — `useTasks` uses it; `useCreateTask` must use the same key for `cancelQueries`/`invalidateQueries`. Changing it breaks Story 2.x mutations.
- **Sonner `Toaster` already mounted** in `main.tsx` inside `ThemeProvider` + `QueryClientProvider`. Do NOT add it again.
- **`noUnusedLocals: true` in tsconfig.app.json** — TypeScript errors on unused imports. Only import what you use.
- **`useTasks` hook** returns `{ data, isLoading, isError }` — no changes needed to it for Story 1.4.
- **`TaskRow.tsx` is a stub** with `flex items-center gap-3 py-4 border-b border-border last:border-b-0` on the `<li>`. The animation classes are additive.
- **Server returns tasks ordered** `completed ASC, created_at DESC` — newest active tasks first. After `onSettled` reconciles the cache via `invalidateQueries`, the server order prevails. Do NOT sort client-side.
- **Error toast copy is fixed** — "Couldn't save — check your connection and try again." (EXPERIENCE.md). Use verbatim; don't paraphrase.

### Testing Patterns

#### `useCreateTask.test.ts` — Mutation Lifecycle

Use `renderHook` with a fresh `QueryClient` wrapper per test:
```typescript
import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCreateTask } from './useCreateTask'

// Mock apiClient at module level
vi.mock('@/lib/apiClient', () => ({
  apiClient: { createTask: vi.fn() },
}))
// Mock sonner toast
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}
```

Key assertions for `onMutate`:
```typescript
// Pre-populate the cache
queryClient.setQueryData(['tasks'], [existingTask])
// Call mutate
act(() => { result.current.mutate('New task') })
// Assert optimistic item prepended
const cached = queryClient.getQueryData<Task[]>(['tasks'])
expect(cached?.[0].description).toBe('New task')
expect(cached?.[0].completed).toBe(false)
expect(cached?.[0].id).not.toBe(existingTask.id)  // temp UUID
expect(cached?.[1]).toBe(existingTask)  // existing preserved
```

#### `AddTaskForm.test.tsx` — Component Tests

Mock `useCreateTask` so tests don't need a real QueryClient:
```typescript
vi.mock('@/hooks/useCreateTask', () => ({
  useCreateTask: vi.fn(),
}))
const mockMutate = vi.fn()
// In beforeEach:
(useCreateTask as ReturnType<typeof vi.fn>).mockReturnValue({
  mutate: mockMutate,
  isPending: false,
})
```

Testing validation (empty submit):
```typescript
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
render(<AddTaskForm />)
await userEvent.click(screen.getByRole('button', { name: /add/i }))
expect(await screen.findByText(/required/i)).toBeInTheDocument()
expect(mockMutate).not.toHaveBeenCalled()
```

Testing spinner:
```typescript
(useCreateTask as ReturnType<typeof vi.fn>).mockReturnValue({
  mutate: mockMutate,
  isPending: true,
})
render(<AddTaskForm />)
expect(screen.getByRole('button', { name: /add/i })).toBeDisabled()
```

### Architecture Compliance Checklist

- **`@task-app/shared` only** — import `Task`, `taskInputSchema`, `TaskInput` from `@task-app/shared`. Never redefine.
- **Hooks are the only data-entry** — `AddTaskForm` calls `useCreateTask()`, never `apiClient` directly.
- **TanStack Query v5 object API** — `cancelQueries({ queryKey: [...] })` not `cancelQueries([...])`.
- **Immutable cache** — always spread: `[tempTask, ...previous]`, never `.push()` or `.unshift()`.
- **Error toast copy is fixed** — verbatim from EXPERIENCE.md.
- **`react-hook-form` + `zodResolver`** — use for form state, not manual `useState` + validation.
- **shadcn `FormMessage`** — displays validation errors inline below the input; no custom error display.

### References

- Architecture: State Management Patterns (TanStack Query v5 optimistic lifecycle) — [Source: architecture.md#Communication Patterns]
- Architecture: `['tasks']` query key, hooks as only data-entry — [Source: architecture.md#Component Boundaries (web)]
- Architecture: Error handling patterns, `apiClient` throws on non-2xx — [Source: architecture.md#Process Patterns]
- Architecture: file structure (`hooks/`, `lib/`, `components/`) — [Source: architecture.md#Complete Project Directory Structure]
- Epics: Story 1.4 AC and test scenarios — [Source: epics.md#Story 1.4]
- EXPERIENCE.md: "Add a task…" placeholder, field clears + refocuses, error toast copy, `prefers-reduced-motion` — [Source: ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md]
- EXPERIENCE.md: State Patterns (optimistic, per-action busy, error) — [Source: ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#State Patterns]
- DESIGN.md: Button primary (teal), Input, Form/FormField pattern — [Source: ux-designs/ux-task-app-bmad-2026-06-08/DESIGN.md#Components]
- Story 1.3 dev notes: `queryKey: ['tasks']` canonical, Toaster already mounted, `noUnusedLocals: true` — [Source: 1-3-frontend-shell-design-system-task-list-and-states.md]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `useCreateTask.test.ts` renamed to `.tsx` (JSX in wrapper component required `.tsx` extension for esbuild)

### Completion Notes List

- AC1: `AddTaskForm` renders visible input (`placeholder="Add a task…"`) and Add button; `FormLabel sr-only` satisfies keyboard/a11y requirement
- AC2: `onSubmit` resets + refocuses synchronously before `mutation.mutate` fires — optimistic clear confirmed by test
- AC3/AC4: `zodResolver(taskInputSchema)` rejects whitespace-only and >500-char inputs; `FormMessage` displays inline validation
- AC5: `onSettled` calls `invalidateQueries({ queryKey: ['tasks'] })` reconciling server UUID — tested via invalidateSpy
- AC6: `onError` rolls back to snapshot via `setQueryData`; `toast.error` with verbatim copy; `onError` mutation callback restores input value
- AC7: `Button disabled={mutation.isPending}` + `<Loader2>` spinner — double-submit impossible; tested with `isPending: true` mock
- AC8: `[tempTask, ...previous]` spread prepends newest-first; server re-order prevails after `onSettled`
- AC9: native form `Enter` submit triggers `handleSubmit`; Tab order follows DOM order (input → button → task rows)
- AC10: `motion-reduce:animate-none` on `<li>` disables animation when `prefers-reduced-motion` is active
- 22 unit tests pass (7 files); 0 regressions; no new TS errors in source files

### File List

- web/src/lib/apiClient.ts (modified)
- web/src/hooks/useCreateTask.ts (created)
- web/src/hooks/useCreateTask.test.tsx (created)
- web/src/components/AddTaskForm.tsx (created)
- web/src/components/AddTaskForm.test.tsx (created)
- web/src/App.tsx (modified)
- web/src/components/TaskRow.tsx (modified)
- e2e/tests/capture-and-clear.spec.ts (modified)

## Change Log

- 2026-06-09: Story 1.4 implemented — add task with optimistic updates, rollback on error, inline validation, spinner, row animation, E2E tests
