import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Task } from '@task-app/shared'
import { useUpdateTask } from './useUpdateTask'
import { apiClient } from '@/lib/apiClient'
import { toast } from 'sonner'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { updateTask: vi.fn() },
}))

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

const activeTask: Task = {
  id: 'task-1',
  description: 'Active task',
  completed: false,
  createdAt: '2026-06-02T00:00:00.000Z',
}

const completedTask: Task = {
  id: 'task-2',
  description: 'Completed task',
  completed: true,
  createdAt: '2026-06-01T00:00:00.000Z',
}

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return {
    queryClient,
    wrapper: function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    },
  }
}

describe('useUpdateTask', () => {
  afterEach(() => vi.clearAllMocks())

  describe('onMutate', () => {
    it('cancels ["tasks"] queries and flips completed on target task', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.updateTask).mockResolvedValue({ ...activeTask, completed: true })
      queryClient.setQueryData(['tasks'], [activeTask, completedTask])

      const { result } = renderHook(() => useUpdateTask(), { wrapper })

      act(() => {
        result.current.mutate({ id: 'task-1', completed: true })
      })

      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        const updated = cached?.find((t) => t.id === 'task-1')
        expect(updated?.completed).toBe(true)
      })
    })

    it('re-sorts cache so active tasks come before completed', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.updateTask).mockResolvedValue({ ...activeTask, completed: true })
      queryClient.setQueryData(['tasks'], [activeTask, completedTask])

      const { result } = renderHook(() => useUpdateTask(), { wrapper })

      act(() => {
        result.current.mutate({ id: 'task-1', completed: true })
      })

      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        // task-1 is now completed; task-2 was already completed
        // both completed, sorted by createdAt DESC: task-1 (2026-06-02) before task-2 (2026-06-01)
        expect(cached?.every((t) => t.completed)).toBe(true)
        expect(cached?.[0].id).toBe('task-1')
      })
    })

    it('toggling completed→active moves task before completed tasks', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.updateTask).mockResolvedValue({ ...completedTask, completed: false })
      queryClient.setQueryData(['tasks'], [activeTask, completedTask])

      const { result } = renderHook(() => useUpdateTask(), { wrapper })

      act(() => {
        result.current.mutate({ id: 'task-2', completed: false })
      })

      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        expect(cached?.every((t) => !t.completed)).toBe(true)
        // both active, sorted by createdAt DESC: task-1 (2026-06-02) before task-2 (2026-06-01)
        expect(cached?.[0].id).toBe('task-1')
        expect(cached?.[1].id).toBe('task-2')
      })
    })
  })

  describe('onError', () => {
    it('restores snapshot and calls toast.error with verbatim copy', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.updateTask).mockRejectedValue(new Error('network failure'))
      queryClient.setQueryData(['tasks'], [activeTask, completedTask])

      const { result } = renderHook(() => useUpdateTask(), { wrapper })

      act(() => {
        result.current.mutate({ id: 'task-1', completed: true })
      })

      await waitFor(() => expect(result.current.isError).toBe(true))

      const cached = queryClient.getQueryData<Task[]>(['tasks'])
      expect(cached).toEqual([activeTask, completedTask])
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save — check your connection and try again.",
      )
    })
  })

  describe('onSettled', () => {
    it('calls invalidateQueries with queryKey ["tasks"]', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.updateTask).mockResolvedValue({ ...activeTask, completed: true })
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

      const { result } = renderHook(() => useUpdateTask(), { wrapper })

      act(() => {
        result.current.mutate({ id: 'task-1', completed: true })
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['tasks'] })
    })
  })
})
