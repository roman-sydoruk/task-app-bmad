import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Task } from '@task-app/shared'
import { useCreateTask } from './useCreateTask'
import { apiClient } from '@/lib/apiClient'
import { toast } from 'sonner'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { createTask: vi.fn() },
}))

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

const existingTask: Task = {
  id: 'existing-id',
  description: 'Existing task',
  completed: false,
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

describe('useCreateTask', () => {
  afterEach(() => vi.clearAllMocks())

  describe('onMutate', () => {
    it('cancels ["tasks"] queries and prepends optimistic item with temp UUID', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.createTask).mockResolvedValue({
        id: 'server-id',
        description: 'New task',
        completed: false,
        createdAt: '2026-06-09T00:00:00.000Z',
      })
      queryClient.setQueryData(['tasks'], [existingTask])

      const { result } = renderHook(() => useCreateTask(), { wrapper })

      act(() => {
        result.current.mutate('New task')
      })

      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        expect(cached?.[0].description).toBe('New task')
        expect(cached?.[0].completed).toBe(false)
        expect(cached?.[0].id).not.toBe(existingTask.id)
        expect(cached?.[1]).toBe(existingTask)
      })
    })
  })

  describe('onError', () => {
    it('removes only the failed optimistic item and calls toast.error with correct copy', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.createTask).mockRejectedValue(new Error('network failure'))
      queryClient.setQueryData(['tasks'], [existingTask])

      const { result } = renderHook(() => useCreateTask(), { wrapper })

      act(() => {
        result.current.mutate('Failing task')
      })

      await waitFor(() => expect(result.current.isError).toBe(true))

      const cached = queryClient.getQueryData<Task[]>(['tasks'])
      expect(cached).toEqual([existingTask])
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save — check your connection and try again.",
      )
    })

    it('concurrent failure removes only its own optimistic item, leaving the other intact', async () => {
      const { queryClient, wrapper } = makeWrapper()

      let rejectA!: (e: Error) => void
      let resolveB!: (t: Task) => void
      vi.mocked(apiClient.createTask)
        .mockImplementationOnce(() => new Promise<Task>((_, rej) => (rejectA = rej)))
        .mockImplementationOnce(
          () =>
            new Promise<Task>((res) => {
              resolveB = res
            }),
        )

      queryClient.setQueryData(['tasks'], [])
      const { result } = renderHook(() => useCreateTask(), { wrapper })

      act(() => result.current.mutate('Task A'))
      act(() => result.current.mutate('Task B'))

      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        expect(cached).toHaveLength(2)
      })

      act(() => rejectA(new Error('Task A failed')))
      await waitFor(() => {
        const cached = queryClient.getQueryData<Task[]>(['tasks'])
        expect(cached).toHaveLength(1)
        expect(cached?.[0].description).toBe('Task B')
      })

      act(() =>
        resolveB({
          id: 'server-b',
          description: 'Task B',
          completed: false,
          createdAt: '2026-06-09T00:00:00.000Z',
        }),
      )
    })
  })

  describe('onSettled', () => {
    it('calls invalidateQueries with queryKey ["tasks"]', async () => {
      const { queryClient, wrapper } = makeWrapper()
      vi.mocked(apiClient.createTask).mockResolvedValue({
        id: 'server-id',
        description: 'New task',
        completed: false,
        createdAt: '2026-06-09T00:00:00.000Z',
      })
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

      const { result } = renderHook(() => useCreateTask(), { wrapper })

      act(() => {
        result.current.mutate('New task')
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['tasks'] })
    })
  })
})
