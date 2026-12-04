// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import messages from '../../messages/en.json'
import { AuthBanner } from './AuthBanner'
import { AuthNote } from './AuthShell'
import { FieldError } from './FieldError'
import { LegalDocLink } from './LegalDocLink'
import { PasswordLengthMeter } from './PasswordLengthMeter'

function wrap(node: ReactNode) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('auth primitives', () => {
  it('draws the length meter inline by default and segmented on request', () => {
    wrap(<PasswordLengthMeter password="a-fairly-long-pass" />)
    const meter = screen.getByRole('progressbar', { name: 'Password strength' })
    expect(meter).toHaveClass('pt-strength', 'pt-strength--inline')
    expect(meter).toHaveAttribute('aria-valuenow', '4')
    cleanup()

    wrap(<PasswordLengthMeter password="abc" segmented />)
    const segmented = screen.getByRole('progressbar', { name: 'Password strength' })
    expect(segmented).not.toHaveClass('pt-strength--inline')
    expect(segmented).toHaveAttribute('aria-valuenow', '1')
  })

  it('shows no meter for an empty password', () => {
    wrap(<PasswordLengthMeter password="" />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('announces a banner as an alert in the matching tone', () => {
    wrap(<AuthBanner tone="warn">Slow down</AuthBanner>)
    const banner = screen.getByRole('alert')
    expect(banner).toHaveClass('pt-note', 'pt-t-warn')
    expect(banner).toHaveTextContent('Slow down')
  })

  it('announces a notice as a status and collapses it while leaving', () => {
    wrap(<AuthNote tone="ok" title="Password updated" hint="Sign in" leaving />)
    const note = screen.getByRole('status')
    expect(note).toHaveClass('pt-t-good', 'pt-note--leaving')
    expect(note).toHaveTextContent('Password updated')
  })

  it('renders a field error as an alert message', () => {
    wrap(<FieldError id="x-error">Required</FieldError>)
    expect(screen.getByRole('alert')).toHaveClass('pt-msg', 'pt-msg--err')
  })

  it('opens a legal document in a themed dialog and keeps the real href', async () => {
    const user = userEvent.setup()
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '')
    }
    wrap(<LegalDocLink document="terms">Terms</LegalDocLink>)

    const link = screen.getByRole('link', { name: 'Terms' })
    expect(link).toHaveAttribute('href')
    await user.click(link)

    const dialog = await screen.findByRole('dialog', { name: /terms/i })
    expect(dialog).toHaveClass('pt-layer', 'pt-viewer')
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('pt-ibtn')
  })
})
