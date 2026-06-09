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
