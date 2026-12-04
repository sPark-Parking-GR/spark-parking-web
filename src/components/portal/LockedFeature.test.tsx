// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}))

import { PlanGateProvider } from '@/components/PlanGate'
import { LockedFeature } from './LockedFeature'

function renderLocked(billingEnabled: boolean, preview?: React.ReactNode) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanGateProvider billingEnabled={billingEnabled}>
        <LockedFeature
          titleId="locked-title"
          title="Rating breakdown"
          pitch="See every star level."
          preview={preview}
        />
      </PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('LockedFeature', () => {
  it('shows the pitch and a link to the billing page', () => {
    renderLocked(true)
    expect(screen.getByRole('heading', { name: 'Rating breakdown' })).toBeInTheDocument()
    expect(screen.getByText('See every star level.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Upgrade your plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
  })

  it('says to contact sPark while billing is off', () => {
    renderLocked(false)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('Contact sPark to change your plan.')).toBeInTheDocument()
  })

  it('keeps the placeholder out of the accessibility tree and inert', () => {
    renderLocked(true, <p>secret preview</p>)
    const preview = screen.getByText('secret preview').parentElement as HTMLElement
    expect(preview).toHaveAttribute('aria-hidden', 'true')
    expect(preview).toHaveAttribute('inert')
  })

  it('hides the default placeholder dashes from assistive tech while the pitch stays readable', () => {
    renderLocked(true)
    const dashes = screen.getAllByText('—')
    for (const dash of dashes) expect(dash.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Rating breakdown' })).toBeInTheDocument()
    expect(screen.getByText('See every star level.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Upgrade your plan' })).toBeInTheDocument()
  })
})
