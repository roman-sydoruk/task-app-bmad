---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 1.3: Frontend Shell — Design System, Task List & States

Status: done

## Story

As a **user**,
I want to open the app and immediately see my task list (or a clear empty/loading state),
so that I have confidence the app is working and know exactly where to start.

## Acceptance Criteria

1. **Given** the teal palette tokens are defined in `web/src/index.css`, **When** the app loads, **Then** shadcn CSS variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--ring`) match the DESIGN.md values; Inter font is loaded with `font-display: swap`.
2. **Given** `main.tsx` renders, **When** the app mounts, **Then** `QueryClientProvider`, `Toaster` (Sonner), and `App` are all present in the React tree.
3. **Given** the task list is fetching for more than 300ms, **When** the user views the page, **Then** `ListSkeleton` shows animated pulse rows with reserved height; no layout shift occurs when content arrives.
4. **Given** the API returns an empty array, **When** the task list renders, **Then** `EmptyState` displays "Nothing here yet. Add your first task above." with no blank screen; the add input area is visible above it.
5. **Given** the API returns tasks, **When** the task list renders, **Then** active tasks appear above completed tasks; within each group, newest-first; each row shows description and completion status.
6. **Given** the app is viewed on a mobile viewport (375px wide), **When** the layout renders, **Then** the task list is full-width with `1rem` gutters; text is ≥ 16px; no horizontal overflow.
7. **Given** the app is viewed on desktop (≥ 640px), **When** the layout renders, **Then** the task list is centered at `max-w-xl` (~576px) with comfortable gutters.
8. **Given** `apiClient.ts` receives a non-2xx response, **When** any fetch is made, **Then** it throws with `{ code, message }` matching the server error envelope, surfacing correctly to TanStack Query's `isError` state.

## Tasks / Subtasks

- [x] Task 1: Install new dependencies (AC: 1, 2, 5)
  - [x] `npm install @tanstack/react-query@^5 -w web`
  - [x] `npm install @fontsource-variable/inter -w web`

- [x] Task 2: Update `web/src/index.css` — teal palette + Inter font (AC: 1)
  - [x] Remove `@import "@fontsource-variable/geist"` line; add `@import "@fontsource-variable/inter";`
  - [x] In `@theme inline`: update `--font-sans` to `'Inter Variable', ui-sans-serif, system-ui, sans-serif`
  - [x] In `@theme inline`: update `--font-heading` to same as `--font-sans`
  - [x] Replace ALL `:root` CSS var values with teal palette hex values from DESIGN.md (see Dev Notes)
  - [x] Update `--radius: 0.5rem` (DESIGN.md requires 0.5rem, default was 0.625rem)
  - [x] Preserve the `.dark {}` block and `@layer base` block structure

- [x] Task 3: Create `web/src/lib/queryClient.ts` (AC: 2)
  - [x] Export singleton `QueryClient` with staleTime 30s, retry 1

- [x] Task 4: Update `web/src/main.tsx` — wire providers (AC: 2)
  - [x] Import `ThemeProvider` from `next-themes`, `QueryClientProvider` from `@tanstack/react-query`
  - [x] Import `Toaster` from `@/components/ui/sonner`, `queryClient` from `@/lib/queryClient`
  - [x] Wrap render tree: `ThemeProvider` (attribute="class", defaultTheme="light") → `QueryClientProvider` → `App`
  - [x] Add `<Toaster />` as sibling to `<App />` inside `QueryClientProvider`

- [x] Task 5: Create `web/src/lib/apiClient.ts` + test (AC: 8)
  - [x] `ApiError` class with `code: string` property
  - [x] Generic `request<T>(path, init?)` helper: throws `ApiError` on non-2xx
  - [x] Export `apiClient.getTasks(): Promise<Task[]>` calling `GET /api/tasks`
  - [x] Write `web/src/lib/apiClient.test.ts` (see Test Scenarios)

- [x] Task 6: Create `web/src/hooks/useTasks.ts` + test (AC: 5, 8)
  - [x] `useTasks()` hook: `useQuery({ queryKey: ['tasks'], queryFn: () => apiClient.getTasks() })`
  - [x] Return type: `UseQueryResult<Task[]>`
  - [x] Write `web/src/hooks/useTasks.test.tsx` (JSX wrapper requires .tsx extension)

- [x] Task 7: Create `web/src/components/states/EmptyState.tsx` + test (AC: 4)
  - [x] Exact copy: "Nothing here yet. Add your first task above."
  - [x] Write `web/src/components/states/EmptyState.test.tsx`

- [x] Task 8: Create `web/src/components/states/ListSkeleton.tsx` + test (AC: 3)
  - [x] 3 skeleton rows using shadcn `<Skeleton>`, `animate-pulse` class, reserved height
  - [x] `aria-label="Loading tasks"` on the container
  - [x] Write `web/src/components/states/ListSkeleton.test.tsx`

- [x] Task 9: Create `web/src/components/TaskRow.tsx` (AC: 5)
  - [x] Props: `{ task: Task }` — displays description + completed visual state
  - [x] Completed: `opacity-50` + `line-through` on description; active: full opacity
  - [x] Note: this is a minimal display-only stub; Stories 2.1–2.3 add checkbox/edit/delete

- [x] Task 10: Create `web/src/components/TaskList.tsx` + test (AC: 3, 4, 5)
  - [x] Uses `useTasks()` hook (not `apiClient` directly)
  - [x] `isLoading` → render `<ListSkeleton />`
  - [x] Empty array → render `<EmptyState />`
  - [x] Has data → render task rows in API-returned order (server already orders active-first, newest-within-group)
  - [x] Write `web/src/components/TaskList.test.tsx` (mock `useTasks`)

- [x] Task 11: Update `web/src/App.tsx` — screen shell (AC: 4, 6, 7)
  - [x] Full-screen background div + centered `max-w-xl` column
  - [x] Header with `<h1>Todo</h1>` and a comment placeholder for AddTaskForm (Story 1.4)
  - [x] `<TaskList />` below header

- [x] Task 12: Update `e2e/playwright.config.ts` — proper webServer config

- [x] Task 13: Create `e2e/tests/capture-and-clear.spec.ts` — Story 1.3 E2E tests (AC: 3, 4, 6, 7)

- [x] Task 14: Clean up orphan scaffold files
  - [x] Delete `web/src/App.css` (not imported anywhere; leftover from vite scaffold)
  - [x] Delete `web/src/assets/hero.png`, `web/src/assets/react.svg`, `web/src/assets/vite.svg`

## Dev Notes

### CRITICAL: New Dependency — TanStack Query v5 Not Installed

`@tanstack/react-query` is NOT in `web/package.json`. Install it before any other task:

```bash
npm install @tanstack/react-query@^5 -w web
```

React 19 + TanStack Query v5: fully compatible with React 19.2.6. No adapter needed.

### CRITICAL: Font Switch — Geist → Inter

Story 1.1 used the shadcn Nova preset which defaulted to Geist (`@fontsource-variable/geist`). This story switches to Inter per DESIGN.md. The switch requires:

1. Install `@fontsource-variable/inter` (includes `font-display: swap`)
2. In `index.css`, replace:
   - `@import "@fontsource-variable/geist"` → `@import "@fontsource-variable/inter";`
   - `--font-sans: 'Geist Variable', sans-serif` → `--font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif`
   - `--font-heading: var(--font-sans)` (keep the same, already a reference)

### CRITICAL: ThemeProvider Required for Sonner

Deferred from Story 1.1: `web/src/components/ui/sonner.tsx` calls `useTheme()` from `next-themes`. Without `ThemeProvider`, the app crashes with a context error when `<Toaster />` is rendered.

`next-themes` is already installed (`"next-themes": "^0.4.6"` in web/package.json). Just wire it in `main.tsx`.

### Teal Palette — Exact CSS Variable Values for `index.css`

Replace the `:root { ... }` block entirely with these DESIGN.md values (use hex — Tailwind v4 CSS vars accept hex):

```css
:root {
  --background: #F8FAFA;
  --foreground: #134E4A;
  --card: #FFFFFF;
  --card-foreground: #134E4A;
  --popover: #FFFFFF;
  --popover-foreground: #134E4A;
  --primary: #0D9488;
  --primary-foreground: #FFFFFF;
  --secondary: #F0FDFA;
  --secondary-foreground: #134E4A;
  --muted: #F0FDFA;
  --muted-foreground: #475569;
  --accent: #F97316;
  --accent-foreground: #FFFFFF;
  --destructive: #DC2626;
  --border: #E2E8F0;
  --input: #E2E8F0;
  --ring: #0D9488;
  --radius: 0.5rem;
  /* keep sidebar/chart vars from original for shadcn compatibility */
  --sidebar: #F0FDFA;
  --sidebar-foreground: #134E4A;
  --sidebar-primary: #0D9488;
  --sidebar-primary-foreground: #FFFFFF;
  --sidebar-accent: #F8FAFA;
  --sidebar-accent-foreground: #134E4A;
  --sidebar-border: #E2E8F0;
  --sidebar-ring: #0D9488;
}

.dark {
  --background: #0B1413;
  --foreground: #E6F4F1;
  --card: #111F1D;
  --card-foreground: #E6F4F1;
  --popover: #111F1D;
  --popover-foreground: #E6F4F1;
  --primary: #14B8A6;
  --primary-foreground: #04201C;
  --secondary: #16302C;
  --secondary-foreground: #E6F4F1;
  --muted: #16302C;
  --muted-foreground: #94A3B8;
  --accent: #F97316;
  --accent-foreground: #FFFFFF;
  --destructive: #F87171;
  --border: #1F3A35;
  --input: #1F3A35;
  --ring: #14B8A6;
  --sidebar: #111F1D;
  --sidebar-foreground: #E6F4F1;
  --sidebar-primary: #14B8A6;
  --sidebar-primary-foreground: #04201C;
  --sidebar-accent: #16302C;
  --sidebar-accent-foreground: #E6F4F1;
  --sidebar-border: #1F3A35;
  --sidebar-ring: #14B8A6;
}
```

Keep the `@theme inline` block structure intact. Only update `--font-sans`, `--font-heading` values and the `:root`/`.dark` color values.

### Exact Implementations

#### `web/src/lib/queryClient.ts`
```typescript
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})
```

#### `web/src/main.tsx` (full replacement)
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from 'next-themes'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@/components/ui/sonner'
import { queryClient } from '@/lib/queryClient'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
```

#### `web/src/lib/apiClient.ts`
```typescript
import type { Task } from '@task-app/shared'

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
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
}
```

Note: `ApiError` is exported so tests can assert `instanceof ApiError`.

#### `web/src/hooks/useTasks.ts`
```typescript
import { useQuery } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { apiClient } from '@/lib/apiClient'

export function useTasks() {
  return useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: () => apiClient.getTasks(),
  })
}
```

#### `web/src/components/states/EmptyState.tsx`
```tsx
export function EmptyState() {
  return (
    <p className="py-12 text-center text-sm text-muted-foreground">
      Nothing here yet. Add your first task above.
    </p>
  )
}
```

#### `web/src/components/states/ListSkeleton.tsx`
```tsx
import { Skeleton } from '@/components/ui/skeleton'

const ROW_COUNT = 3

export function ListSkeleton() {
  return (
    <ul aria-label="Loading tasks" className="divide-y divide-border">
      {Array.from({ length: ROW_COUNT }).map((_, i) => (
        <li key={i} className="py-4">
          <Skeleton className="h-5 w-full animate-pulse" />
        </li>
      ))}
    </ul>
  )
}
```

#### `web/src/components/TaskRow.tsx` (minimal stub — extended in Stories 2.1–2.3)
```tsx
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'

interface TaskRowProps {
  task: Task
}

export function TaskRow({ task }: TaskRowProps) {
  return (
    <li className="flex items-center gap-3 py-4 border-b border-border last:border-b-0">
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

#### `web/src/components/TaskList.tsx`
```tsx
import { useTasks } from '@/hooks/useTasks'
import { EmptyState } from '@/components/states/EmptyState'
import { ListSkeleton } from '@/components/states/ListSkeleton'
import { TaskRow } from '@/components/TaskRow'

export function TaskList() {
  const { data: tasks, isLoading } = useTasks()

  if (isLoading) return <ListSkeleton />
  if (!tasks || tasks.length === 0) return <EmptyState />

  return (
    <ul className="divide-y divide-border">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  )
}
```

Note: server already returns tasks ordered active-first, newest-within-group (Story 1.2 migration index). No client-side sort needed here.

#### `web/src/App.tsx` (full replacement)
```tsx
import { TaskList } from '@/components/TaskList'

function App() {
  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-xl px-4 py-8">
        <header className="mb-6 space-y-4">
          <h1 className="text-2xl font-semibold text-foreground">Todo</h1>
          {/* AddTaskForm renders here — Story 1.4 */}
        </header>
        <TaskList />
      </main>
    </div>
  )
}

export default App
```

#### `e2e/playwright.config.ts` (full replacement)
```typescript
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    cwd: '../',
  },
})
```

Note: `cwd: '../'` runs `npm run dev` from project root, which starts both Vite (port 5173) and the Express server (port 3001) concurrently. Vite proxy then forwards `/api` → server.

### Test Implementations

#### `web/src/lib/apiClient.test.ts`
```typescript
import { ApiError, apiClient } from './apiClient'

describe('apiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('throws ApiError with code and message on non-2xx', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: { code: 'NOT_FOUND', message: 'Task not found' } }),
    } as Response)

    await expect(apiClient.getTasks()).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Task not found',
    })
    await expect(apiClient.getTasks()).rejects.toBeInstanceOf(ApiError)
  })

  it('uses INTERNAL_ERROR code when error body is unparseable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => { throw new Error('bad json') },
    } as unknown as Response)

    await expect(apiClient.getTasks()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
  })

  it('returns parsed JSON array on 200', async () => {
    const tasks = [{ id: 'a', description: 'Test', completed: false, createdAt: '2026-06-09T00:00:00Z' }]
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => tasks,
    } as Response)

    await expect(apiClient.getTasks()).resolves.toEqual(tasks)
  })
})
```

#### `web/src/hooks/useTasks.test.ts`
```typescript
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useTasks } from './useTasks'
import { apiClient } from '@/lib/apiClient'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { getTasks: vi.fn() },
}))

function makeWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

describe('useTasks', () => {
  afterEach(() => vi.clearAllMocks())

  it('query key is ["tasks"]; starts in loading state', () => {
    vi.mocked(apiClient.getTasks).mockResolvedValue([])
    const { result } = renderHook(() => useTasks(), { wrapper: makeWrapper() })
    expect(result.current.isLoading).toBe(true)
  })

  it('on success data is typed Task[]', async () => {
    const tasks = [{ id: 'x', description: 'Do it', completed: false, createdAt: '2026-06-09T00:00:00Z' }]
    vi.mocked(apiClient.getTasks).mockResolvedValue(tasks)
    const { result } = renderHook(() => useTasks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(tasks)
  })

  it('on fetch error isError is true', async () => {
    vi.mocked(apiClient.getTasks).mockRejectedValue(new Error('network failure'))
    const { result } = renderHook(() => useTasks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
```

#### `web/src/components/states/EmptyState.test.tsx`
```tsx
import { render, screen } from '@testing-library/react'
import { EmptyState } from './EmptyState'

describe('EmptyState', () => {
  it('renders exact copy', () => {
    render(<EmptyState />)
    expect(screen.getByText('Nothing here yet. Add your first task above.')).toBeInTheDocument()
  })
})
```

#### `web/src/components/states/ListSkeleton.test.tsx`
```tsx
import { render } from '@testing-library/react'
import { ListSkeleton } from './ListSkeleton'

describe('ListSkeleton', () => {
  it('renders 3 skeleton rows with animate-pulse', () => {
    const { container } = render(<ListSkeleton />)
    const skeletons = container.querySelectorAll('.animate-pulse')
    expect(skeletons.length).toBe(3)
  })

  it('has accessible label on the list container', () => {
    const { getByLabelText } = render(<ListSkeleton />)
    expect(getByLabelText('Loading tasks')).toBeInTheDocument()
  })
})
```

#### `web/src/components/TaskList.test.tsx`
```tsx
import { render, screen } from '@testing-library/react'
import { TaskList } from './TaskList'
import * as useTasksModule from '@/hooks/useTasks'
import type { Task } from '@task-app/shared'

vi.mock('@/hooks/useTasks')

const mockUseTasks = vi.mocked(useTasksModule.useTasks)

describe('TaskList', () => {
  it('renders ListSkeleton when isLoading=true', () => {
    mockUseTasks.mockReturnValue({ isLoading: true, data: undefined, isError: false } as any)
    render(<TaskList />)
    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument()
  })

  it('renders EmptyState when data is []', () => {
    mockUseTasks.mockReturnValue({ isLoading: false, data: [], isError: false } as any)
    render(<TaskList />)
    expect(screen.getByText('Nothing here yet. Add your first task above.')).toBeInTheDocument()
  })

  it('renders one row per task', () => {
    const tasks: Task[] = [
      { id: '1', description: 'Active task', completed: false, createdAt: '2026-06-09T00:00:00Z' },
      { id: '2', description: 'Done task', completed: true, createdAt: '2026-06-09T00:00:00Z' },
    ]
    mockUseTasks.mockReturnValue({ isLoading: false, data: tasks, isError: false } as any)
    render(<TaskList />)
    expect(screen.getByText('Active task')).toBeInTheDocument()
    expect(screen.getByText('Done task')).toBeInTheDocument()
  })

  it('active task renders before completed (API order preserved)', () => {
    const tasks: Task[] = [
      { id: '1', description: 'Active', completed: false, createdAt: '2026-06-09T01:00:00Z' },
      { id: '2', description: 'Completed', completed: true, createdAt: '2026-06-09T00:00:00Z' },
    ]
    mockUseTasks.mockReturnValue({ isLoading: false, data: tasks, isError: false } as any)
    const { container } = render(<TaskList />)
    const items = container.querySelectorAll('li')
    expect(items[0]).toHaveTextContent('Active')
    expect(items[1]).toHaveTextContent('Completed')
  })
})
```

#### `e2e/tests/capture-and-clear.spec.ts` (Story 1.3 portion)
```typescript
import { test, expect } from '@playwright/test'

test.describe('Story 1.3 — Frontend Shell', () => {
  test('empty state shows friendly prompt', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.goto('/')
    await expect(page.getByText('Nothing here yet. Add your first task above.')).toBeVisible()
  })

  test('loading skeleton appears while fetching', async ({ page }) => {
    let resolve: () => void
    const delayed = new Promise<void>((r) => (resolve = r))

    await page.route('/api/tasks', async (route) => {
      await delayed
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    })

    const nav = page.goto('/')
    await expect(page.getByLabel('Loading tasks')).toBeVisible()
    resolve!()
    await nav
    await expect(page.getByLabel('Loading tasks')).not.toBeVisible()
  })

  test('responsive — mobile: no horizontal scroll, text ≥ 16px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(375)
    const fontSize = await page.evaluate(
      () => parseFloat(getComputedStyle(document.body).fontSize),
    )
    expect(fontSize).toBeGreaterThanOrEqual(16)
  })

  test('responsive — desktop: task list centered at max-w-xl', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const main = page.locator('main')
    const box = await main.boundingBox()
    expect(box?.width).toBeLessThanOrEqual(576 + 32) // max-w-xl + px-4 each side
  })
})
```

### Architecture Compliance

- **`@task-app/shared` for Task type** — import `Task` from `@task-app/shared` everywhere (apiClient, useTasks, TaskRow, TaskList, tests). Never redefine.
- **Hooks are the only data-entry point** — `TaskList` uses `useTasks()`, never calls `apiClient` directly. Components never call `apiClient` directly.
- **TanStack Query v5 API** — `useQuery({ queryKey: [...], queryFn: ... })` (object form). The v4 positional args form does not exist in v5.
- **`queryKey: ['tasks']`** — this exact key is used for `invalidateQueries` in Stories 1.4 and 2.x mutations. Do NOT change it.
- **Error toast copy** — "Couldn't save — check your connection and try again." (from EXPERIENCE.md). Not used in this story but the toast is wired; Stories 1.4+ fire it from mutation `onError`.
- **No client-side sort in TaskList** — server returns tasks in correct order (active-first, newest-within-group via `ORDER BY completed ASC, created_at DESC` in taskRepo). Adding a client sort here would duplicate that logic and risk divergence during optimistic updates in Story 1.4.
- **Tailwind v4 class naming** — use `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `divide-border` (mapped in `@theme inline`). These map to the CSS vars.
- **shadcn `<Skeleton>` component** — already installed at `web/src/components/ui/skeleton.tsx`. Import from `@/components/ui/skeleton`.
- **Path aliases** — use `@/` for all imports within `web/src/`. tsconfig.app.json has `"@/*": ["./src/*"]`.
- **No `React` import needed** — Vite react-jsx transform handles JSX. TypeScript 5+ React 17+ automatic JSX. Do not add `import React from 'react'` unless using a React API explicitly.

### Previous Story Intelligence (Stories 1.1 & 1.2)

- **Geist font installed by shadcn Nova preset (1.1)** — `@fontsource-variable/geist` is in web/package.json. Story 1.3 switches to Inter. Do NOT remove `@fontsource-variable/geist` from package.json (avoid lockfile churn) — just stop importing it in index.css.
- **`web/src/index.css` currently** has shadcn Nova preset (gray/slate colors, Geist font). This file needs a full `:root` block replacement, not just additions.
- **`web/src/main.tsx` currently** has only `createRoot(...)` with `<App />` — no QueryClientProvider or ThemeProvider.
- **`web/src/App.tsx` currently** is the placeholder from Story 1.1 (`<div style={{...}}><h1>task-app-bmad</h1>...</div>`). Replace entirely.
- **`web/src/lib/utils.ts`** already exists (shadcn `cn()` utility). Do NOT recreate.
- **`web/src/test-setup.ts`** already exists (`import '@testing-library/jest-dom'`). Do NOT recreate.
- **Vitest config** in `vite.config.ts` has `globals: true` — no need to import `describe/it/expect/vi` in web test files.
- **Server on port 3001** — Vite proxy already configured in `vite.config.ts` (`/api` → `http://localhost:3001`). apiClient calls `/api/tasks` (relative path), NOT `http://localhost:3001/api/tasks`.
- **`App.css` still exists** at `web/src/App.css` — leftover vite scaffold file, not imported by current App.tsx. Safe to delete.
- **`noUnusedLocals: true` in tsconfig.app.json** — TypeScript will error on unused imports. Be careful to only import what is used.

### File Map

| File | Action |
|------|--------|
| `web/package.json` | **UPDATE** — add `@tanstack/react-query`, `@fontsource-variable/inter` |
| `web/src/index.css` | **UPDATE** — swap font import + replace `:root` teal palette |
| `web/src/main.tsx` | **UPDATE** — add ThemeProvider + QueryClientProvider + Toaster |
| `web/src/App.tsx` | **UPDATE** — replace placeholder with shell layout |
| `web/src/App.css` | **DELETE** |
| `web/src/assets/hero.png` | **DELETE** |
| `web/src/assets/react.svg` | **DELETE** |
| `web/src/assets/vite.svg` | **DELETE** |
| `web/src/lib/queryClient.ts` | **CREATE** |
| `web/src/lib/apiClient.ts` | **CREATE** |
| `web/src/lib/apiClient.test.ts` | **CREATE** |
| `web/src/hooks/useTasks.ts` | **CREATE** |
| `web/src/hooks/useTasks.test.ts` | **CREATE** |
| `web/src/components/states/EmptyState.tsx` | **CREATE** |
| `web/src/components/states/EmptyState.test.tsx` | **CREATE** |
| `web/src/components/states/ListSkeleton.tsx` | **CREATE** |
| `web/src/components/states/ListSkeleton.test.tsx` | **CREATE** |
| `web/src/components/TaskRow.tsx` | **CREATE** (stub; extended in 2.x) |
| `web/src/components/TaskList.tsx` | **CREATE** |
| `web/src/components/TaskList.test.tsx` | **CREATE** |
| `e2e/playwright.config.ts` | **UPDATE** — proper webServer config |
| `e2e/tests/capture-and-clear.spec.ts` | **CREATE** — Story 1.3 E2E tests |

### References

- DESIGN.md: teal palette hex values — [Source: ux-designs/ux-task-app-bmad-2026-06-08/DESIGN.md#Colors]
- DESIGN.md: Inter font, 16px body, `--radius: 0.5rem` — [Source: ux-designs/ux-task-app-bmad-2026-06-08/DESIGN.md#Typography]
- EXPERIENCE.md: state patterns (loading 300ms, skeleton) — [Source: ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#State Patterns]
- EXPERIENCE.md: empty state copy, error toast copy — [Source: ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#Voice and Tone]
- EXPERIENCE.md: responsive breakpoints (mobile <640px, desktop ≥640px) — [Source: ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#Responsive & Platform]
- Architecture: TanStack Query v5, `['tasks']` query key, onMutate/onError/onSettled lifecycle — [Source: architecture.md#State Management Patterns]
- Architecture: hooks are only data-entry to React components — [Source: architecture.md#Component Boundaries (web)]
- Architecture: apiClient typed fetch wrapper, throws on non-2xx — [Source: architecture.md#Process Patterns > Error Handling Patterns]
- Architecture: web file structure (hooks/, lib/, components/) — [Source: architecture.md#Complete Project Directory Structure]
- Epics: Story 1.3 AC and test scenarios — [Source: epics.md#Story 1.3]
- Deferred-work: ThemeProvider needed for Sonner (deferred from 1.1) — [Source: deferred-work.md]
- Story 1.1 dev notes: Geist font from Nova preset; teal tokens deferred to 1.3 — [Source: 1-1-monorepo-scaffold-and-shared-schema.md#Dev Agent Record]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- Task 6 test file: story spec named it `useTasks.test.ts` but the wrapper JSX required `.tsx` extension — used `useTasks.test.tsx` instead.
- TS errors in `tsconfig.app.json` (deprecated `baseUrl`) and `vite.config.ts` (test key type) are pre-existing from baseline commit `b8dbe73`, not introduced by this story.

### Completion Notes List

- Installed `@tanstack/react-query@^5.101.0` and `@fontsource-variable/inter@^5.2.8` in web workspace.
- Replaced shadcn Nova gray/slate palette with teal DESIGN.md hex values; switched font from Geist to Inter Variable; set `--radius: 0.5rem`.
- Wired `ThemeProvider` (next-themes) + `QueryClientProvider` (TanStack Query v5) + `Toaster` (Sonner) in `main.tsx` — resolves deferred ThemeProvider item from Story 1.1.
- `apiClient.ts`: typed fetch wrapper with `ApiError` class (code + message), 204-safe, throws on non-2xx with server error envelope extraction.
- `useTasks.ts`: TanStack Query v5 hook with `queryKey: ['tasks']` (canonical key for invalidation in Stories 1.4, 2.x).
- `TaskList.tsx`: delegates loading→`ListSkeleton`, empty→`EmptyState`, data→`TaskRow` per task; no client-side sort (server orders correctly).
- `TaskRow.tsx`: minimal display-only stub; `opacity-50 line-through` for completed tasks. Extended in Stories 2.1–2.3.
- `App.tsx`: full-screen shell with `max-w-xl` centered column, `<h1>Todo</h1>`, comment placeholder for Story 1.4 `AddTaskForm`.
- E2E: `playwright.config.ts` upgraded with `fullyParallel`, `retries`, `devices`, `timeout`; `capture-and-clear.spec.ts` covers AC 3, 4, 6, 7.
- Deleted orphan scaffold files: `App.css`, `assets/hero.png`, `assets/react.svg`, `assets/vite.svg`.
- All 13 unit tests pass (5 test files); zero regressions.

### File List

- `web/package.json` (modified)
- `package-lock.json` (modified)
- `web/src/index.css` (modified)
- `web/src/main.tsx` (modified)
- `web/src/App.tsx` (modified)
- `web/src/App.css` (deleted)
- `web/src/assets/hero.png` (deleted)
- `web/src/assets/react.svg` (deleted)
- `web/src/assets/vite.svg` (deleted)
- `web/src/lib/queryClient.ts` (created)
- `web/src/lib/apiClient.ts` (created)
- `web/src/lib/apiClient.test.ts` (created)
- `web/src/hooks/useTasks.ts` (created)
- `web/src/hooks/useTasks.test.tsx` (created)
- `web/src/components/states/EmptyState.tsx` (created)
- `web/src/components/states/EmptyState.test.tsx` (created)
- `web/src/components/states/ListSkeleton.tsx` (created)
- `web/src/components/states/ListSkeleton.test.tsx` (created)
- `web/src/components/TaskRow.tsx` (created)
- `web/src/components/TaskList.tsx` (created)
- `web/src/components/TaskList.test.tsx` (created)
- `e2e/playwright.config.ts` (modified)
- `e2e/tests/capture-and-clear.spec.ts` (created)

## Review Findings

- [x] [Review][Decision] AC-5 ambiguity — strikethrough accepted as sufficient completion status indicator; checkbox to be added in Stories 2.1–2.3 [web/src/components/TaskRow.tsx:10]
- [x] [Review][Patch] TaskList does not handle isError state — on fetch failure, isLoading=false and data=undefined causes EmptyState to render with misleading "Nothing here yet" message [web/src/components/TaskList.tsx:7]
- [x] [Review][Patch] Content-Type: application/json sent on all requests including GET — may cause unnecessary CORS preflight on some proxies/CDNs; header should only be set when a body is present [web/src/lib/apiClient.ts:14]
- [x] [Review][Patch] Missing newline at end of index.css [web/src/index.css:120]
- [x] [Review][Defer] No response body validation against shared taskSchema — res.json() cast directly to Task[] without zod parse; malformed server data passes silently [web/src/lib/apiClient.ts:22] — deferred, architectural concern out of story scope
- [x] [Review][Defer] E2E webServer command may not start Express backend — all current tests mock /api/tasks but future non-mocked E2E tests will fail if backend isn't running [e2e/playwright.config.ts:17] — deferred, current tests unaffected

## Change Log

- 2026-06-09: Story 1.3 implemented — frontend shell with teal design system, TanStack Query wiring, task list states (loading skeleton, empty state, task rows), responsive shell layout, apiClient error handling, E2E config update, orphan scaffold cleanup. 13 unit tests added across 5 test files.
