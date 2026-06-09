import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Task } from '@task-app/shared'
import { TaskRow } from './TaskRow'
import { useUpdateTask } from '@/hooks/useUpdateTask'

vi.mock('@/hooks/useUpdateTask', () => ({
  useUpdateTask: vi.fn(),
}))

vi.mock('./DeleteTaskDialog', () => ({
  DeleteTaskDialog: vi.fn(({ open }: { open: boolean; onOpenChange: (v: boolean) => void; task: unknown }) =>
    open ? <div data-testid="delete-dialog" /> : null,
  ),
}))

const mockMutate = vi.fn()
const mockReset = vi.fn()

beforeEach(() => {
  vi.mocked(useUpdateTask).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    reset: mockReset,
  } as ReturnType<typeof useUpdateTask>)
})

afterEach(() => vi.clearAllMocks())

const activeTask: Task = {
  id: 'task-1',
  description: 'Buy groceries',
  completed: false,
  createdAt: '2026-06-01T00:00:00.000Z',
}

const completedTask: Task = {
  id: 'task-2',
  description: 'Write tests',
  completed: true,
  createdAt: '2026-06-01T00:00:00.000Z',
}

describe('TaskRow', () => {
  it('renders checkbox unchecked for active task', () => {
    render(<TaskRow task={activeTask} />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveAttribute('data-state', 'unchecked')
  })

  it('renders checkbox checked for completed task', () => {
    render(<TaskRow task={completedTask} />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveAttribute('data-state', 'checked')
  })

  it('active task description has no strikethrough or dimmed styling', () => {
    render(<TaskRow task={activeTask} />)
    const span = screen.getByText('Buy groceries')
    expect(span.className).not.toContain('line-through')
    expect(span.className).not.toContain('opacity-50')
  })

  it('completed task description has line-through and opacity-50', () => {
    render(<TaskRow task={completedTask} />)
    const span = screen.getByText('Write tests')
    expect(span.className).toContain('line-through')
    expect(span.className).toContain('opacity-50')
  })

  it('clicking checkbox calls toggleTask with correct id and flipped completed', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(mockMutate).toHaveBeenCalledWith({ id: 'task-1', completed: true })
  })

  it('clicking completed checkbox calls toggleTask with completed=false', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={completedTask} />)
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(mockMutate).toHaveBeenCalledWith({ id: 'task-2', completed: false })
  })

  it('checkbox is disabled when isPending=true', () => {
    vi.mocked(useUpdateTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
      reset: mockReset,
    } as ReturnType<typeof useUpdateTask>)
    render(<TaskRow task={activeTask} />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toBeDisabled()
  })

  it('checkbox has aria-label matching the task description', () => {
    render(<TaskRow task={activeTask} />)
    expect(screen.getByRole('checkbox', { name: 'Buy groceries' })).toBeInTheDocument()
  })

  it('Space on focused <li> row calls toggleTask', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    const row = screen.getByRole('listitem')
    await user.type(row, ' ')
    expect(mockMutate).toHaveBeenCalledWith({ id: 'task-1', completed: true })
  })

  it('Space on <li> row does nothing when isPending', async () => {
    vi.mocked(useUpdateTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
      reset: mockReset,
    } as ReturnType<typeof useUpdateTask>)
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    const row = screen.getByRole('listitem')
    await user.type(row, ' ')
    expect(mockMutate).not.toHaveBeenCalled()
  })
})

describe('TaskRow — inline edit', () => {
  it('clicking description span enters edit mode with pre-seeded value', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    expect(screen.getByRole('textbox')).toHaveValue('Buy groceries')
  })

  it('clicking Edit button enters edit mode with pre-seeded value', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByRole('button', { name: 'Edit task' }))
    expect(screen.getByRole('textbox')).toHaveValue('Buy groceries')
  })

  it('typing new text and pressing Enter calls mutate with description', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, 'New description')
    await user.keyboard('{Enter}')
    expect(mockMutate).toHaveBeenCalledWith({ id: 'task-1', description: 'New description' })
  })

  it('pressing Escape exits edit mode and restores original description without calling mutate', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('blurring with empty text exits edit mode without calling mutate', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.tab()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('blurring with unchanged text exits edit mode without calling mutate', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    await user.tab()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('edit input is disabled while mutation is in-flight (isPending=true)', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    expect(screen.getByRole('textbox')).not.toBeDisabled()
    vi.mocked(useUpdateTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
      reset: mockReset,
    } as ReturnType<typeof useUpdateTask>)
    rerender(<TaskRow task={activeTask} />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('clicking description span while isPending does not open edit mode', async () => {
    vi.mocked(useUpdateTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
      reset: mockReset,
    } as ReturnType<typeof useUpdateTask>)
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('>500 chars: shows charError message, stays in edit mode, does not call mutate', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'a'.repeat(501) } })
    await user.keyboard('{Enter}')
    expect(screen.getByText(/500 characters or fewer/)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('blurring with changed text calls mutate with the new description', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, 'Changed via blur')
    await user.tab()
    expect(mockMutate).toHaveBeenCalledWith({ id: 'task-1', description: 'Changed via blur' })
  })

  it('Edit button has aria-label "Edit task"', () => {
    render(<TaskRow task={activeTask} />)
    expect(screen.getByRole('button', { name: 'Edit task' })).toBeInTheDocument()
  })

  it('Delete button has aria-label "Delete task"', () => {
    render(<TaskRow task={activeTask} />)
    expect(screen.getByRole('button', { name: 'Delete task' })).toBeInTheDocument()
  })

  it('clicking Delete button opens the confirmation dialog', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete task' }))
    expect(screen.getByTestId('delete-dialog')).toBeInTheDocument()
  })

  it('Delete button is disabled while in edit mode', async () => {
    const user = userEvent.setup()
    render(<TaskRow task={activeTask} />)
    await user.click(screen.getByText('Buy groceries'))
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete task' })).toBeDisabled()
  })

  it('calls reset when task.id changes between renders', () => {
    const { rerender } = render(<TaskRow task={activeTask} />)
    expect(mockReset).toHaveBeenCalledTimes(1)

    rerender(<TaskRow task={activeTask} />)
    expect(mockReset).toHaveBeenCalledTimes(1)

    rerender(<TaskRow task={completedTask} />)
    expect(mockReset).toHaveBeenCalledTimes(2)
  })
})
