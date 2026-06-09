import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddTaskForm } from './AddTaskForm'
import { useCreateTask } from '@/hooks/useCreateTask'

vi.mock('@/hooks/useCreateTask', () => ({
  useCreateTask: vi.fn(),
}))

const mockMutate = vi.fn()

beforeEach(() => {
  vi.mocked(useCreateTask).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  } as ReturnType<typeof useCreateTask>)
})

afterEach(() => vi.clearAllMocks())

describe('AddTaskForm', () => {
  it('renders input with placeholder and Add button', () => {
    render(<AddTaskForm />)
    expect(screen.getByPlaceholderText('Add a task…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add/i })).toBeInTheDocument()
  })

  it('empty submit shows validation message; mutate not called', async () => {
    render(<AddTaskForm />)
    await userEvent.click(screen.getByRole('button', { name: /add/i }))
    expect(await screen.findByText(/required/i)).toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('whitespace-only submit shows validation message; mutate not called', async () => {
    render(<AddTaskForm />)
    await userEvent.type(screen.getByPlaceholderText('Add a task…'), '   ')
    await userEvent.click(screen.getByRole('button', { name: /add/i }))
    expect(await screen.findByText(/required/i)).toBeInTheDocument()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('valid submit calls mutate with trimmed description', async () => {
    render(<AddTaskForm />)
    await userEvent.type(screen.getByPlaceholderText('Add a task…'), '  Buy milk  ')
    await userEvent.click(screen.getByRole('button', { name: /add/i }))
    await vi.waitFor(() => {
      expect(mockMutate).toHaveBeenCalledWith('Buy milk', expect.any(Object))
    })
  })

  it('input clears after valid submit', async () => {
    render(<AddTaskForm />)
    const input = screen.getByPlaceholderText('Add a task…')
    await userEvent.type(input, 'Buy milk')
    await userEvent.click(screen.getByRole('button', { name: /add/i }))
    await vi.waitFor(() => {
      expect((input as HTMLInputElement).value).toBe('')
    })
  })

  it('Add button is disabled and shows spinner when isPending', () => {
    vi.mocked(useCreateTask).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as ReturnType<typeof useCreateTask>)
    render(<AddTaskForm />)
    expect(screen.getByRole('button', { name: /adding/i })).toBeDisabled()
    expect(screen.getByLabelText(/adding/i)).toBeInTheDocument()
  })
})
