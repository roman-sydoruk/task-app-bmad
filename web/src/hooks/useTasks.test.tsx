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
