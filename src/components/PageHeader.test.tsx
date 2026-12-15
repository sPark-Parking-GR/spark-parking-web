// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PageHeader } from './PageHeader'

afterEach(cleanup)

describe('PageHeader count', () => {
  it('shows the total beside the title once it is above three', () => {
    render(<PageHeader title="Facilities" count={4} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Facilities4')
    expect(screen.getByText('4')).toHaveClass('pt-phead__count')
  })

  it.each([0, 1, 3])('shows nothing for a total of %i', (count) => {
    render(<PageHeader title="Facilities" count={count} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Facilities$/)
  })

  it('shows nothing when no total is given', () => {
    render(<PageHeader title="Facilities" />)
    expect(document.querySelector('.pt-phead__count')).toBeNull()
  })
})
