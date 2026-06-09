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

const task: Task = {
  id: 't1',
  description: 'Buy milk',
  completed: false,
  createdAt: '2026-01-01T00:00:00Z',
}

beforeEach(() => {
  vi.mocked(useDeleteTask).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  } as ReturnType<typeof useDeleteTask>)
})

afterEach(() => vi.clearAllMocks())

describe('DeleteTaskDialog', () => {
  it('renders the exact dialog copy', () => {
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    expect(screen.getByText("Delete this task? This can't be undone.")).toBeInTheDocument()
  })

  it('Cancel button calls onOpenChange(false) without calling mutate', async () => {
    const user = userEvent.setup()
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('Delete button calls mutate with correct task id and onSuccess callback', async () => {
    const user = userEvent.setup()
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    await user.click(screen.getByRole('button', { name: /^delete$/i }))
    expect(mockMutate).toHaveBeenCalledWith(
      { id: 't1' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('onSuccess callback closes the dialog', async () => {
    const user = userEvent.setup()
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    await user.click(screen.getByRole('button', { name: /^delete$/i }))
    const [[, callbacks]] = mockMutate.mock.calls as [[unknown, { onSuccess: () => void }]]
    callbacks.onSuccess()
    expect(mockOnOpenChange).toHaveBeenCalledWith(false)
  })

  it('Delete button is disabled when isPending=true', () => {
    vi.mocked(useDeleteTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as ReturnType<typeof useDeleteTask>)
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    expect(screen.getByRole('button', { name: /delete/i })).toBeDisabled()
  })

  it('Cancel button is disabled when isPending=true', () => {
    vi.mocked(useDeleteTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as ReturnType<typeof useDeleteTask>)
    render(<DeleteTaskDialog task={task} open={true} onOpenChange={mockOnOpenChange} />)
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled()
  })

  it('does not render dialog content when open=false', () => {
    render(<DeleteTaskDialog task={task} open={false} onOpenChange={mockOnOpenChange} />)
    expect(screen.queryByText("Delete this task? This can't be undone.")).not.toBeInTheDocument()
  })
})
