import { render, screen } from '@testing-library/react'
import { EmptyState } from './EmptyState'

describe('EmptyState', () => {
  it('renders exact copy', () => {
    render(<EmptyState />)
    expect(screen.getByText('Nothing here yet. Add your first task above.')).toBeInTheDocument()
  })
})
