import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { useDeleteTask } from './useDeleteTask'
import { apiClient } from '@/lib/apiClient'
import { toast } from 'sonner'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { deleteTask: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, Wrapper }
}

const task1: Task = { id: 't1', description: 'Keep me', completed: false, createdAt: '2026-01-01T00:00:00Z' }
const task2: Task = { id: 't2', description: 'Delete me', completed: false, createdAt: '2026-01-02T00:00:00Z' }

describe('useDeleteTask', () => {
  it('onMutate removes target task from cache', async () => {
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(['tasks'], [task1, task2])

    vi.mocked(apiClient.deleteTask).mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })
    await act(async () => {
      result.current.mutate({ id: 't2' })
      await new Promise((r) => setTimeout(r, 0))
    })

    const cached = queryClient.getQueryData<Task[]>(['tasks'])
    expect(cached).toHaveLength(1)
    expect(cached?.[0].id).toBe('t1')
  })

  it('onMutate snapshots cache so onError can restore it', async () => {
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(['tasks'], [task1, task2])

    vi.mocked(apiClient.deleteTask).mockRejectedValue(new Error('network fail'))

    const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })

    await act(async () => {
      result.current.mutate({ id: 't2' })
      await new Promise((r) => setTimeout(r, 10))
    })

    const cached = queryClient.getQueryData<Task[]>(['tasks'])
    expect(cached).toHaveLength(2)
    expect(toast.error).toHaveBeenCalledWith("Couldn't save — check your connection and try again.")
  })

  it('onMutate handles empty cache gracefully (covers ?? [] branches)', async () => {
    const { queryClient, Wrapper } = createWrapper()
    // No setQueryData — cache is undefined

    vi.mocked(apiClient.deleteTask).mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })
    await act(async () => {
      result.current.mutate({ id: 't1' })
      await new Promise((r) => setTimeout(r, 0))
    })

    const cached = queryClient.getQueryData<Task[]>(['tasks'])
    expect(cached).toEqual([])
  })

  it('onSettled invalidates the tasks query', async () => {
    const { queryClient, Wrapper } = createWrapper()
    queryClient.setQueryData(['tasks'], [task1])

    vi.mocked(apiClient.deleteTask).mockResolvedValue(undefined)

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useDeleteTask(), { wrapper: Wrapper })
    await act(async () => {
      result.current.mutate({ id: 't1' })
      await new Promise((r) => setTimeout(r, 10))
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['tasks'] })
  })
})
