import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'

vi.mock('@/lib/apiClient', () => ({
  apiClient: { getTasks: vi.fn().mockResolvedValue([]) },
}))
vi.mock('@/hooks/useUpdateTask', () => ({
  useUpdateTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false, reset: vi.fn() })),
}))
vi.mock('@/hooks/useDeleteTask', () => ({
  useDeleteTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}))
vi.mock('@/hooks/useCreateTask', () => ({
  useCreateTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}))

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

describe('App', () => {
  it('renders without crashing', () => {
    renderApp()
    expect(document.body).toBeTruthy()
  })

  it('renders the Todo heading', () => {
    const { getByRole } = renderApp()
    expect(getByRole('heading', { name: 'Todo' })).toBeInTheDocument()
  })
})
