import { render, screen } from '@testing-library/react'
import { TaskList } from './TaskList'
import * as useTasksModule from '@/hooks/useTasks'
import type { Task } from '@task-app/shared'

vi.mock('@/hooks/useTasks')
vi.mock('@/hooks/useUpdateTask', () => ({
  useUpdateTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false, reset: vi.fn() })),
}))
vi.mock('@/hooks/useDeleteTask', () => ({
  useDeleteTask: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}))

const mockUseTasks = vi.mocked(useTasksModule.useTasks)

describe('TaskList', () => {
  it('renders ListSkeleton when isLoading=true', () => {
    mockUseTasks.mockReturnValue({ isLoading: true, data: undefined, isError: false } as unknown as ReturnType<typeof useTasksModule.useTasks>)
    render(<TaskList />)
    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument()
  })

  it('renders EmptyState when data is []', () => {
    mockUseTasks.mockReturnValue({ isLoading: false, data: [], isError: false } as unknown as ReturnType<typeof useTasksModule.useTasks>)
    render(<TaskList />)
    expect(screen.getByText('Nothing here yet. Add your first task above.')).toBeInTheDocument()
  })

  it('renders one row per task', () => {
    const tasks: Task[] = [
      { id: '1', description: 'Active task', completed: false, createdAt: '2026-06-09T00:00:00Z' },
      { id: '2', description: 'Done task', completed: true, createdAt: '2026-06-09T00:00:00Z' },
    ]
    mockUseTasks.mockReturnValue({ isLoading: false, data: tasks, isError: false } as unknown as ReturnType<typeof useTasksModule.useTasks>)
    render(<TaskList />)
    expect(screen.getByText('Active task')).toBeInTheDocument()
    expect(screen.getByText('Done task')).toBeInTheDocument()
  })

  it('active task renders before completed (API order preserved)', () => {
    const tasks: Task[] = [
      { id: '1', description: 'Active', completed: false, createdAt: '2026-06-09T01:00:00Z' },
      { id: '2', description: 'Completed', completed: true, createdAt: '2026-06-09T00:00:00Z' },
    ]
    mockUseTasks.mockReturnValue({ isLoading: false, data: tasks, isError: false } as unknown as ReturnType<typeof useTasksModule.useTasks>)
    const { container } = render(<TaskList />)
    const items = container.querySelectorAll('li')
    expect(items[0]).toHaveTextContent('Active')
    expect(items[1]).toHaveTextContent('Completed')
  })
})
