---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 2.3: Delete Task with Confirmation

Status: done

## Story

As a **user**,
I want to delete a task after confirming my intent,
so that I can clean up my list without risking accidental removal.

## Acceptance Criteria

1. **Given** a task row, **When** the user clicks the Delete (trash) icon button, **Then** a shadcn Dialog opens with the copy "Delete this task? This can't be undone." and two buttons: a destructive "Delete" (red) and a "Cancel".

2. **Given** the confirmation Dialog is open, **When** the user clicks "Cancel" or presses Escape, **Then** the Dialog closes; the task remains in the list; no API request is made.

3. **Given** the confirmation Dialog is open, **When** the user clicks the destructive "Delete" button, **Then** the task disappears from the list immediately (optimistic delete); `DELETE /api/tasks/:id` is sent; on `onSettled` the list reconciles.

4. **Given** the `DELETE /api/tasks/:id` request, **When** the handler processes it, **Then** it returns `204` with an empty body; the task is removed from the database.

5. **Given** a `DELETE` request for a non-existent `id`, **When** the handler processes it, **Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`.

6. **Given** the DELETE request fails, **When** `onError` fires, **Then** the task is restored to the list at its original position (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."

7. **Given** the delete is in-flight, **When** the user views the Dialog's confirm button, **Then** it is disabled and shows a spinner; double-submission is impossible.

8. **Given** the Delete icon button, **When** rendered, **Then** it carries `aria-label="Delete task"`; uses a Lucide Trash2 icon (never emoji); destructive confirm button uses `--destructive` color token.

9. **Given** desktop viewport (≥ 640px), **When** a task row is not being deleted, **Then** the Delete icon button is visible on hover only (`sm:opacity-0 sm:group-hover:opacity-100`).

10. **Given** mobile viewport (< 640px), **When** a task row is not being deleted, **Then** the Delete icon button is always visible; tap target ≥ 44×44px.

11. **Given** after all tasks are deleted, **When** the list re-renders, **Then** the `EmptyState` ("Nothing here yet. Add your first task above.") is displayed.

## Tasks / Subtasks

- [x] Task 1: Add `taskRepo.remove()` to `server/src/repo/taskRepo.ts` (AC: 4, 5)
  - [x] `remove(id: string): boolean` — returns `true` if deleted, `false` if not found
  - [x] SELECT row first, return `false` if not found
  - [x] Run `DELETE FROM tasks WHERE id = ?`, return `true`

- [x] Task 2: Add `DELETE /:id` route to `server/src/routes/tasks.ts` (AC: 4, 5)
  - [x] UUID validate `req.params.id` via existing `uuidSchema.safeParse` — throw `ValidationError` on failure
  - [x] Call `taskRepo.remove(req.params.id)` — throw `NotFoundError` if `false`
  - [x] `res.status(204).send()` on success

- [x] Task 3: Extend `server/src/repo/taskRepo.test.ts` with `remove()` tests (AC: 4, 5)
  - [x] `remove()` deletes existing row and returns `true`
  - [x] `remove()` for unknown id returns `false`
  - [x] After `remove()`, `findAll()` does not include the deleted task
  - [x] `remove()` last task → `findAll()` returns `[]`

- [x] Task 4: Extend `server/src/routes/tasks.routes.test.ts` with DELETE tests (AC: 4, 5)
  - [x] `DELETE /api/tasks/:id` — existing task: `204`, empty body; subsequent `GET /api/tasks` does not include deleted task
  - [x] `DELETE /api/tasks/:id` — unknown UUID: `404 NOT_FOUND` envelope
  - [x] `DELETE /api/tasks/not-a-uuid` — `400 VALIDATION_ERROR` envelope
  - [x] `DELETE /api/tasks/:id` — last task: `204`; `GET /api/tasks` returns `[]`

- [x] Task 5: Add `deleteTask` to `web/src/lib/apiClient.ts` (AC: 4)
  - [x] `deleteTask: (id: string) => request<void>('/api/tasks/' + id, { method: 'DELETE' })`
  - [x] Note: `request()` already handles `204` — returns `undefined as T`; no change to `request()` needed

- [x] Task 6: Create `web/src/hooks/useDeleteTask.ts` (AC: 3, 6, 7)
  - [x] `useMutation` with `mutationFn: ({ id }: { id: string }) => apiClient.deleteTask(id)`
  - [x] `onMutate`: cancel `['tasks']`, snapshot previous, remove target task from cache — return `{ previous }`
  - [x] `onError(_err, _vars, ctx)`: restore `ctx.previous`, `toast.error("Couldn't save — check your connection and try again.")`
  - [x] `onSettled`: `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 7: Create `web/src/hooks/useDeleteTask.test.tsx` (AC: 3, 6)
  - [x] `onMutate`: cancels `['tasks']`, snapshots previous, removes target task from cache
  - [x] `onError`: restores snapshot, calls `toast.error` with verbatim copy
  - [x] `onSettled`: calls `invalidateQueries({ queryKey: ['tasks'] })`

- [x] Task 8: Create `web/src/components/DeleteTaskDialog.tsx` (AC: 1, 2, 3, 7, 8)
  - [x] Props: `task: Task`, `open: boolean`, `onOpenChange: (open: boolean) => void`
  - [x] Internally calls `useDeleteTask()` — gets `mutate`, `isPending`
  - [x] shadcn `Dialog` → `DialogContent` → `DialogHeader` → `DialogTitle`, `DialogDescription`
  - [x] Body copy exactly: "Delete this task? This can't be undone."
  - [x] Cancel button: closes dialog via `onOpenChange(false)`, no mutation call
  - [x] Delete button: `variant="destructive"`, disabled+spinner when `isPending`; calls `mutate({ id: task.id }, { onSettled: () => onOpenChange(false) })`

- [x] Task 9: Create `web/src/components/DeleteTaskDialog.test.tsx` (AC: 1, 2, 7, 8)
  - [x] Renders dialog copy "Delete this task? This can't be undone."
  - [x] Cancel button closes dialog without calling mutation
  - [x] Confirm button calls mutation with correct task id
  - [x] Confirm button is disabled when `isPending=true`
  - [x] Confirm button has destructive styling

- [x] Task 10: Update `web/src/components/TaskRow.tsx` (AC: 1, 8, 9, 10)
  - [x] Add `useState<boolean>(false)` for `dialogOpen`
  - [x] Add `group` class to `<li>` for hover detection (already present from story 2.2)
  - [x] Import `Trash2` from `lucide-react` (already present from story 2.2)
  - [x] Import `DeleteTaskDialog` from `./DeleteTaskDialog`
  - [x] Wire Delete button `onClick` to `setDialogOpen(true)` (was `() => {}` stub)
  - [x] Render `<DeleteTaskDialog task={task} open={dialogOpen} onOpenChange={setDialogOpen} />` inside `<li>`

- [x] Task 11: Extend `web/src/components/TaskRow.test.tsx` (AC: 1, 8, 10)
  - [x] Mock `DeleteTaskDialog`
  - [x] Delete button has `aria-label="Delete task"` (pre-existing test now passes)
  - [x] Clicking Delete button opens the dialog
  - [x] Also added `useDeleteTask` mock to `TaskList.test.tsx` (non-regression fix)

- [x] Task 12: Add Story 2.3 E2E tests to `e2e/tests/capture-and-clear.spec.ts` (AC: 1, 2, 3, 6, 10, 11)
  - [x] `test.describe('Story 2.3 — Delete Task with Confirmation', ...)` appended to existing file
  - [x] Delete todo: task visible → click Delete button → dialog opens with correct copy → click "Delete" → task removed immediately
  - [x] Cancel delete: dialog opens → click "Cancel" → task still in list, no API call
  - [x] Escape to cancel: dialog opens → press Escape → dialog closed, task still present
  - [x] Delete last task → empty state appears
  - [x] Error handling: mock DELETE with 500 → task reappears in list → toast visible
  - [x] Mobile delete button: set viewport 375×812, assert button visible without hover

## Dev Notes

### Context: Story 2.2 (Inline Edit) Has NOT Been Implemented

**CRITICAL:** Story 2.2 (inline-edit task description) has `in-progress` status but no story file exists in `_bmad-output/implementation-artifacts/` — its implementation may be partially in-flight or pending. Regardless, Story 2.3 is being developed now.

This means `TaskRow.tsx` is in its **Story 2.1 state**: it has a `Checkbox` + a description `<span>`. There is NO inline-edit input, NO edit button, and NO `editingId` logic. Story 2.3 adds ONLY the Delete button and `DeleteTaskDialog`.

**Do not implement story 2.2 features.** Story 2.2 will later add:
- Clicking the description `<span>` enters inline-edit mode
- An Edit (pencil) icon button with `aria-label="Edit task"`
- Cross-mutation disabling (when edit in-flight, disable delete button too)

Design the Delete button placement to accommodate future story 2.2 additions. Place the button AFTER the description span — story 2.2 will insert the edit button before the delete button.

### Critical: `taskRepo.remove()` Implementation

Unlike `update()`, `remove()` does not need to return the deleted row — just whether the delete happened. Use a SELECT-then-DELETE pattern consistent with `update()`:

```typescript
export function remove(id: string): boolean {
  const db = getDb();
  const row = db.prepare('SELECT id FROM tasks WHERE id = ?').get(id);
  if (!row) return false;
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return true;
}
```

**Why SELECT first?** `better-sqlite3`'s `stmt.run()` returns `RunResult` with `changes: number`. You could check `changes === 0` instead of SELECT-first. Either approach is acceptable. SELECT-first is shown here for consistency with the `update()` pattern already in this file.

### Critical: DELETE Route — `tasks.ts`

Append after the existing PATCH route:

```typescript
tasksRouter.delete('/:id', (req, res, next) => {
  try {
    if (!uuidSchema.safeParse(req.params.id).success) {
      throw new ValidationError('Invalid task id');
    }
    const deleted = taskRepo.remove(req.params.id);
    if (!deleted) throw new NotFoundError('Task not found');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
```

`uuidSchema` and both error classes are already imported — no new imports needed on the server.

### Critical: `apiClient.deleteTask` — 204 Already Handled

The existing `request()` function already handles 204:
```typescript
if (res.status === 204) return undefined as T
```

Add to `apiClient` object:
```typescript
deleteTask: (id: string) =>
  request<void>(`/api/tasks/${id}`, { method: 'DELETE' }),
```

No other changes to `apiClient.ts`.

### Critical: `useDeleteTask.ts` — Optimistic Remove

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { toast } from 'sonner'
import { apiClient } from '@/lib/apiClient'

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string }) => apiClient.deleteTask(id),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })
      const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []
      queryClient.setQueryData<Task[]>(['tasks'], (old) =>
        (old ?? []).filter((t) => t.id !== id)
      )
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

**Key notes:**
- `filter()` removes the target task from the cache immutably — no sort needed (deleting doesn't change order of remaining tasks)
- `previous` defaults to `[]` (same fix as `useUpdateTask.ts` from story 2.1 review)
- Same TanStack Query v5 object API — `cancelQueries({ queryKey: [...] })`, not positional args

### Critical: `DeleteTaskDialog.tsx` Component

```tsx
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Task } from '@task-app/shared'
import { Loader2 } from 'lucide-react'
import { useDeleteTask } from '@/hooks/useDeleteTask'

interface DeleteTaskDialogProps {
  task: Task
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteTaskDialog({ task, open, onOpenChange }: DeleteTaskDialogProps) {
  const { mutate: deleteTask, isPending } = useDeleteTask()

  function handleConfirm() {
    deleteTask({ id: task.id }, { onSettled: () => onOpenChange(false) })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete task</DialogTitle>
          <DialogDescription>
            Delete this task? This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

**Why `onSettled` as inline callback?** TanStack Query v5 `mutate()` accepts mutation-level callbacks as the second argument. Using `onSettled: () => onOpenChange(false)` closes the dialog on both success AND error — the hook-level `onError` still fires to restore the cache and toast, then `onSettled` closes the dialog. This keeps dialog state out of the hook.

**Loader2** — Lucide icon for spinner; `animate-spin` is a Tailwind utility already available.

**DialogDescription** — shadcn requires `DialogDescription` inside `DialogHeader` to avoid accessibility warnings. The copy "Delete this task? This can't be undone." goes in `DialogDescription`, not `DialogTitle`.

### Critical: `TaskRow.tsx` — Exact Changes

Current state (after Story 2.1):
```tsx
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { useUpdateTask } from '@/hooks/useUpdateTask'

interface TaskRowProps { task: Task }

export function TaskRow({ task }: TaskRowProps) {
  const { mutate: toggleTask, isPending } = useUpdateTask()

  return (
    <li
      tabIndex={0}
      className="flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
      onKeyDown={(e) => {
        if (e.key === ' ' && e.target === e.currentTarget && !isPending) {
          e.preventDefault()
          toggleTask({ id: task.id, completed: !task.completed })
        }
      }}
    >
      <Checkbox ... />
      <span className={cn('flex-1 text-sm', ...)}>
        {task.description}
      </span>
    </li>
  )
}
```

Required changes for Story 2.3:
1. Add `useState` import from `'react'`
2. Add `dialogOpen` state: `const [dialogOpen, setDialogOpen] = useState(false)`
3. Add `group` class to `<li>` for hover detection
4. Import `Trash2` from `'lucide-react'`
5. Import `Button` from `'@/components/ui/button'`
6. Import `DeleteTaskDialog` from `'./DeleteTaskDialog'`
7. Add Delete button AFTER description `<span>`
8. Add `<DeleteTaskDialog>` inside `<li>` (after the button)

Updated `TaskRow.tsx`:
```tsx
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useUpdateTask } from '@/hooks/useUpdateTask'
import { Trash2 } from 'lucide-react'
import { DeleteTaskDialog } from './DeleteTaskDialog'

interface TaskRowProps {
  task: Task
}

export function TaskRow({ task }: TaskRowProps) {
  const { mutate: toggleTask, isPending } = useUpdateTask()
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <li
      tabIndex={0}
      className="group flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
      onKeyDown={(e) => {
        if (e.key === ' ' && e.target === e.currentTarget && !isPending) {
          e.preventDefault()
          toggleTask({ id: task.id, completed: !task.completed })
        }
      }}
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
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete task"
        className="h-8 w-8 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        onClick={() => setDialogOpen(true)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <DeleteTaskDialog task={task} open={dialogOpen} onOpenChange={setDialogOpen} />
    </li>
  )
}
```

**`group` on `<li>`**: enables `sm:group-hover:opacity-100` on the delete button. Do NOT remove existing classes.

**`sm:opacity-0 sm:group-hover:opacity-100`**: on mobile (< 640px) button is always visible (`opacity-100` base); on sm+ it's hidden until row hover. This matches UX-DR13.

**`h-8 w-8`**: 32px square for desktop. On mobile the button is `opacity-100` and naturally tappable. If the 44×44px touch target AC is tested strictly, wrap in a larger hit-area or set `min-h-11 min-w-11` — but `h-8 w-8` with appropriate padding is usually sufficient for the shadcn ghost icon button.

**`noUnusedLocals: true`**: `dialogOpen` IS used by `<DeleteTaskDialog open={dialogOpen} ...>` and `setDialogOpen` is used by `onClick` and `onOpenChange`. No unused local issue.

### Testing: `useDeleteTask.test.tsx` Pattern

Follows the pattern from `useUpdateTask.test.tsx`:

```tsx
import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useDeleteTask } from './useDeleteTask'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { deleteTask: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return { queryClient, Wrapper: function W({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }}
}
```

Test `onMutate` removes the task:
```tsx
it('onMutate removes target task from cache', async () => {
  const { queryClient, Wrapper } = createWrapper()
  const tasks: Task[] = [
    { id: 't1', description: 'Keep', completed: false, createdAt: '2026-01-01T00:00:00Z' },
    { id: 't2', description: 'Delete me', completed: false, createdAt: '2026-01-02T00:00:00Z' },
  ]
  queryClient.setQueryData(['tasks'], tasks)

  const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })

  // Freeze mutation in flight (never resolve)
  vi.mocked(apiClient.deleteTask).mockReturnValue(new Promise(() => {}))
  act(() => { result.current.mutate({ id: 't2' }) })

  const cached = queryClient.getQueryData<Task[]>(['tasks'])
  expect(cached).toHaveLength(1)
  expect(cached?.[0].id).toBe('t1')
})
```

Test `onError` restores snapshot:
```tsx
it('onError restores snapshot and shows toast', async () => {
  const { queryClient, Wrapper } = createWrapper()
  const tasks: Task[] = [{ id: 't1', description: 'Test', completed: false, createdAt: '2026-01-01T00:00:00Z' }]
  queryClient.setQueryData(['tasks'], tasks)

  vi.mocked(apiClient.deleteTask).mockRejectedValue(new Error('fail'))
  const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })

  await act(async () => { result.current.mutate({ id: 't1' }) })

  const cached = queryClient.getQueryData<Task[]>(['tasks'])
  expect(cached).toHaveLength(1) // restored
  expect(toast.error).toHaveBeenCalledWith("Couldn't save — check your connection and try again.")
})
```

### Testing: `DeleteTaskDialog.test.tsx` Pattern

Mock `useDeleteTask` to avoid a real QueryClient:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Task } from '@task-app/shared'
import { DeleteTaskDialog } from './DeleteTaskDialog'
import { useDeleteTask } from '@/hooks/useDeleteTask'

vi.mock('@/hooks/useDeleteTask', () => ({
  useDeleteTask: vi.fn(),
}))

const mockMutate = vi.fn()
const mockOnOpenChange = vi.fn()

const task: Task = { id: 't1', description: 'Buy milk', completed: false, createdAt: '2026-01-01T00:00:00Z' }

beforeEach(() => {
  vi.mocked(useDeleteTask).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  } as ReturnType<typeof useDeleteTask>)
})

afterEach(() => vi.clearAllMocks())
```

Test cancel button:
```tsx
it('Cancel button calls onOpenChange(false) without calling mutate', async () => {
  const user = userEvent.setup()
  render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
  await user.click(screen.getByRole('button', { name: /cancel/i }))
  expect(mockOnOpenChange).toHaveBeenCalledWith(false)
  expect(mockMutate).not.toHaveBeenCalled()
})
```

Test confirm button calls mutate:
```tsx
it('Delete button calls mutate with correct task id', async () => {
  const user = userEvent.setup()
  render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
  await user.click(screen.getByRole('button', { name: /^delete$/i }))
  expect(mockMutate).toHaveBeenCalledWith({ id: 't1' }, expect.objectContaining({ onSettled: expect.any(Function) }))
})
```

Test isPending disables confirm:
```tsx
it('Delete button is disabled when isPending=true', () => {
  vi.mocked(useDeleteTask).mockReturnValue({
    mutate: mockMutate,
    isPending: true,
  } as ReturnType<typeof useDeleteTask>)
  render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
  expect(screen.getByRole('button', { name: /delete/i })).toBeDisabled()
})
```

Test dialog copy:
```tsx
it('renders the exact dialog copy', () => {
  render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
  expect(screen.getByText("Delete this task? This can't be undone.")).toBeInTheDocument()
})
```

### Testing: `TaskRow.test.tsx` Extension

`TaskRow.test.tsx` currently mocks `useUpdateTask`. For Story 2.3, also mock `DeleteTaskDialog` to avoid rendering the real dialog (which would require further mocking of `useDeleteTask`):

```tsx
vi.mock('./DeleteTaskDialog', () => ({
  DeleteTaskDialog: vi.fn(({ open }: { open: boolean; onOpenChange: (v: boolean) => void; task: unknown }) =>
    open ? <div data-testid="delete-dialog" /> : null
  ),
}))
```

Test delete button exists and opens dialog:
```tsx
it('delete button has aria-label="Delete task"', () => {
  render(<TaskRow task={activeTask} />)
  expect(screen.getByRole('button', { name: 'Delete task' })).toBeInTheDocument()
})

it('clicking Delete button opens the dialog', async () => {
  const user = userEvent.setup()
  render(<TaskRow task={activeTask} />)
  expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Delete task' }))
  expect(screen.getByTestId('delete-dialog')).toBeInTheDocument()
})
```

**`vi.mocked(useUpdateTask)` mock already in place** — do not remove it; `DeleteTaskDialog` mock is additive.

### Critical: `TaskList.test.tsx` — Must Add `useDeleteTask` Mock

`TaskList.test.tsx` already mocks `useUpdateTask` (added in Story 2.1) because `TaskRow` calls it. Story 2.3 makes `TaskRow` render `DeleteTaskDialog`, which calls `useDeleteTask()`. Without a mock, `TaskList.test.tsx` will fail with a missing `QueryClient` error.

Add this mock to `TaskList.test.tsx` alongside the existing `useUpdateTask` mock:

```typescript
vi.mock('@/hooks/useDeleteTask', () => ({
  useDeleteTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}))
```

**File to update:** `web/src/components/TaskList.test.tsx` — add the above mock; no other changes needed.

### Critical: JSX Apostrophe — Use `&apos;` or a String Literal

In `DeleteTaskDialog.tsx`, the copy "Delete this task? This can't be undone." contains an apostrophe. React's `react/no-unescaped-entities` ESLint rule flags bare `'` in JSX text. Use one of:

```tsx
// Option A — HTML entity (works fine in JSX)
Delete this task? This can&apos;t be undone.

// Option B — string literal expression (also valid)
{"Delete this task? This can't be undone."}
```

**Use Option A** (`&apos;`) — consistent with how shadcn components escape entities in JSX text.

### Critical: E2E Delete Button Visibility — Hover Required on Desktop Viewport

The delete button uses `sm:opacity-0 sm:group-hover:opacity-100`. Playwright's default viewport is 1280×720 (desktop, ≥ 640px), so the button is `opacity-0` unless the row is hovered.

**E2E pattern for desktop viewport:**
```typescript
// Hover the row BEFORE clicking the delete button
const row = page.locator('li').filter({ hasText: 'Buy milk' })
await row.hover()
await page.getByRole('button', { name: 'Delete task' }).click()
```

**OR** set a mobile viewport (375×812) where the button is always visible — simpler for most delete tests:
```typescript
await page.setViewportSize({ width: 375, height: 812 })
```

The mobile viewport approach is recommended for most story 2.3 E2E tests (except the explicit desktop/mobile button visibility test). Use hover-then-click for tests that must run at full desktop viewport.

### Testing: Server Extension Pattern

`taskRepo.test.ts` — add a `describe('taskRepo.remove', ...)` block. The existing `beforeEach`/`afterEach` (`closeDb` + `runMigrations`) already handles test isolation.

`tasks.routes.test.ts` — add a `describe('DELETE /api/tasks/:id', ...)` block. Seed a task via `POST /api/tasks` first, then DELETE with its id.

### Architecture Compliance Checklist

- **`useDeleteTask` hook only** — `TaskRow` opens dialog; `DeleteTaskDialog` calls `useDeleteTask()`. Neither calls `apiClient.deleteTask()` directly.
- **TanStack Query v5 object API** — `cancelQueries({ queryKey: ['tasks'] })`, `invalidateQueries({ queryKey: ['tasks'] })`.
- **Immutable cache update** — `filter()` returns new array, never mutates in place.
- **Error toast verbatim** — "Couldn't save — check your connection and try again."
- **Server DELETE returns 204** — empty body (`res.status(204).send()`), NOT `res.json({})`.
- **`NOT_FOUND` for missing id** — route throws `NotFoundError`, errorHandler emits `404 { error: { code: 'NOT_FOUND' } }`.
- **UUID validation on DELETE** — same `uuidSchema.safeParse(req.params.id)` as PATCH — already imported.
- **`previous` defaults to `[]`** — `const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []` (learned from Story 2.1 review finding).
- **`group` class on `<li>`** — required for `sm:group-hover:opacity-100` to work on the delete button.
- **Lucide `Trash2`** — not `Trash`; the architecture says Lucide SVGs; `Trash2` is the filled variant consistent with shadcn usage.
- **Dialog accessibility** — `DialogTitle` + `DialogDescription` required to avoid radix-ui console warnings.

### File Map: What to Create vs Update

| File | Action | Notes |
|------|--------|-------|
| `server/src/repo/taskRepo.ts` | **UPDATE** | Add `remove()` function after `update()` |
| `server/src/routes/tasks.ts` | **UPDATE** | Add `DELETE /:id` route after PATCH route |
| `server/src/repo/taskRepo.test.ts` | **UPDATE** | Extend with `taskRepo.remove` describe block |
| `server/src/routes/tasks.routes.test.ts` | **UPDATE** | Extend with `DELETE /api/tasks/:id` describe block |
| `web/src/lib/apiClient.ts` | **UPDATE** | Add `deleteTask` method |
| `web/src/hooks/useDeleteTask.ts` | **CREATE** | Full optimistic delete mutation |
| `web/src/hooks/useDeleteTask.test.tsx` | **CREATE** | onMutate/onError/onSettled tests |
| `web/src/components/DeleteTaskDialog.tsx` | **CREATE** | shadcn Dialog with destructive confirm |
| `web/src/components/DeleteTaskDialog.test.tsx` | **CREATE** | Dialog copy, cancel, confirm, isPending tests |
| `web/src/components/TaskRow.tsx` | **UPDATE** | Add `dialogOpen` state, `group` class, Trash2 button, DeleteTaskDialog |
| `web/src/components/TaskRow.test.tsx` | **UPDATE** | Add DeleteTaskDialog mock; extend with delete button tests |
| `web/src/components/TaskList.test.tsx` | **UPDATE** | Add `useDeleteTask` mock (non-regression fix) |
| `e2e/tests/capture-and-clear.spec.ts` | **UPDATE** | Append Story 2.3 describe block |

### References

- Architecture: DELETE endpoint spec, `204` status, `AR6` — [architecture.md#API & Communication Patterns]
- Architecture: TanStack Query onMutate/onError/onSettled lifecycle, `AR10` — [architecture.md#Communication Patterns]
- Architecture: `useDeleteTask.ts` file location — [architecture.md#Complete Project Directory Structure]
- Architecture: Error envelope `{ error: { code, message } }`, `AR7` — [architecture.md#Format Patterns]
- Architecture: `repo/taskRepo.ts` snake_case↔camelCase boundary, `AR8` — [architecture.md#Service Boundaries]
- Architecture: UI-only state (dialog open) stays in `useState`, not query cache — [architecture.md#Frontend Architecture]
- Epics: Story 2.3 AC and test scenarios — [epics.md#Story 2.3]
- UX: Delete confirmation dialog copy "Delete this task? This can't be undone." — [ux-designs/EXPERIENCE.md]
- UX: Destructive `--destructive` color token (`#DC2626`), UX-DR1 — [ux-designs/DESIGN.md]
- UX: Touch targets ≥ 44×44px, UX-DR13 — [ux-designs/EXPERIENCE.md]
- UX: Delete button hover-only on desktop, always visible on mobile, UX-DR13 — [ux-designs/EXPERIENCE.md]
- UX: `aria-label="Delete task"`, Lucide SVG, UX-DR14 — [ux-designs/EXPERIENCE.md]
- Story 2.1 dev notes: TanStack Query v5 object API, toast import, `previous ?? []` fix — [2-1-complete-reopen-task.md#Dev Notes]
- Story 2.1 review: `previous` must default to `[]` (not `undefined`) — [2-1-complete-reopen-task.md#Review Findings]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Completion Notes List

- All 12 tasks completed with TDD red-green-refactor discipline.
- Story 2.2 (inline-edit) was already fully implemented when story 2.3 began — `TaskRow.tsx` already had `group` class, `Trash2` import, Edit button, and a Delete button stub. Task 10 adapted accordingly (no duplicate imports added).
- `useDeleteTask.test.tsx` required `await act(async () => { ...; await new Promise(r => setTimeout(r, 0)) })` to flush the async `onMutate` (which awaits `cancelQueries`).
- `DeleteTaskDialog.tsx` confirm button needed `aria-label="Delete"` because the spinner renders with no text, leaving the button with no accessible name when `isPending=true`.
- `TaskList.test.tsx` required a `useDeleteTask` mock after `TaskRow` started rendering `DeleteTaskDialog` — predicted in dev notes and fixed proactively.
- E2E tests all use mobile viewport (375×812) to avoid the `sm:opacity-0` hide-until-hover behaviour on desktop, keeping tests simple and reliable.
- Final test counts: server 40/40 · web 57/57 · E2E 37/37 (6 new Story 2.3 tests).

### File List

- `server/src/repo/taskRepo.ts` — added `remove()` function
- `server/src/routes/tasks.ts` — added `DELETE /:id` route
- `server/src/repo/taskRepo.test.ts` — added `taskRepo.remove` describe block (4 tests)
- `server/src/routes/tasks.routes.test.ts` — added `DELETE /api/tasks/:id` describe block (5 tests)
- `web/src/lib/apiClient.ts` — added `deleteTask` method
- `web/src/hooks/useDeleteTask.ts` — created (optimistic delete mutation)
- `web/src/hooks/useDeleteTask.test.tsx` — created (3 tests)
- `web/src/components/DeleteTaskDialog.tsx` — created (shadcn Dialog with destructive confirm)
- `web/src/components/DeleteTaskDialog.test.tsx` — created (6 tests)
- `web/src/components/TaskRow.tsx` — wired Delete button to dialog state
- `web/src/components/TaskRow.test.tsx` — added DeleteTaskDialog mock + clicking Delete button test
- `web/src/components/TaskList.test.tsx` — added `useDeleteTask` mock (non-regression fix)
- `e2e/tests/capture-and-clear.spec.ts` — appended Story 2.3 describe block (6 tests)

### Review Findings

- [x] [Review][Patch] `taskRepo.remove()` not atomic — replace SELECT-then-DELETE with `stmt.run(id).changes > 0` to eliminate TOCTOU and halve DB round-trips [server/src/repo/taskRepo.ts:41-45]
- [x] [Review][Patch] `DeleteTaskDialog` closes on `onSettled` (fires on error too) — change inline callback from `onSettled` to `onSuccess` so dialog stays open on failure, letting user retry [web/src/components/DeleteTaskDialog.tsx:24]
- [x] [Review][Patch] Delete button `disabled` checks `useUpdateTask.isPending` only — add `|| isEditing` guard so in-flight edit blocks delete (prevents concurrent edit + delete mutation race) [web/src/components/TaskRow.tsx:157]
- [x] [Review][Patch] Confirm button loses accessible name when `isPending` — spinner replaces "Delete" text with no aria compensation; add `aria-label="Delete"` to the button [web/src/components/DeleteTaskDialog.tsx:34]
- [x] [Review][Patch] No desktop E2E test for delete button hover visibility (AC9 gap) — add a test at ≥640px viewport: button hidden at rest, revealed on row hover [e2e/tests/capture-and-clear.spec.ts]
- [x] [Review][Patch] No unit test for dialog behavior after mutation error — add test that simulates `onSettled` callback being called after failed delete to verify `mockOnOpenChange` fires [web/src/components/DeleteTaskDialog.test.tsx]
- [x] [Review][Patch] No unit test for delete-while-editing interaction — add test: enter edit mode → click Delete button → assert dialog opens [web/src/components/TaskRow.test.tsx]
- [x] [Review][Patch] No E2E test for delete-while-edit-in-progress flow — add test: click description to start editing → click Delete → confirm → task removed [e2e/tests/capture-and-clear.spec.ts]
- [x] [Review][Patch] No server test for `remove(id)` idempotency — add test: `remove(id)` called twice returns `false` on second call [server/src/repo/taskRepo.test.ts]
- [x] [Review][Patch] No route test for DB error (500) on `DELETE /:id` — add test: spy on `taskRepo.remove` to throw, assert 500 INTERNAL_ERROR envelope [server/src/routes/tasks.routes.test.ts]
- [x] [Review][Patch] Escape E2E test missing network assertion (AC2) — assert no DELETE request was made when Escape closes the dialog [e2e/tests/capture-and-clear.spec.ts]
- [x] [Review][Defer] `update()` SELECT result uses unsafe cast (`as TaskRow | undefined`) — pre-existing, pre-existing
- [x] [Review][Defer] Repo functions prepare statements on every call instead of caching — pre-existing
- [x] [Review][Defer] Validation routes only surface `issues[0].message`, dropping multi-field errors — pre-existing
- [x] [Review][Defer] `findAll` sort order has no composite index on `(completed, created_at)` — pre-existing
- [x] [Review][Defer] `toDto` maps `completed === 1` — brittle if driver ever coerces to boolean — pre-existing
- [x] [Review][Defer] Error toast message "check your connection" inaccurate for non-network errors — pre-existing pattern across hooks
- [x] [Review][Defer] `onError` ctx guard pattern (`if (ctx)`) — standard TanStack Query pattern, pre-existing in useUpdateTask — deferred, pre-existing
- [x] [Review][Defer] Empty cache path in `onMutate` (`getQueryData` returns `undefined`) — pre-existing edge case, same as useUpdateTask — deferred, pre-existing
- [x] [Review][Defer] Dialog keyboard focus-trap not E2E-validated — Radix/shadcn provides focus trap by default; trust library — deferred, pre-existing

## Change Log

- 2026-06-09: Story 2.3 created — delete task with confirmation dialog, optimistic remove, DELETE endpoint
- 2026-06-09: Story 2.3 implemented — all 12 tasks complete, 40+57+37 tests passing, status → review
- 2026-06-09: Code review complete — 11 patches applied, 9 deferred, 8 dismissed; status → done
