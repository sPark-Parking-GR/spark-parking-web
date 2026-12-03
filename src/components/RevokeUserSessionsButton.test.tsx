// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const refresh = vi.hoisted(() => vi.fn())
const revokeUserSessionsAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('@/lib/identity-actions', () => ({ revokeUserSessionsAction }))

import { RevokeUserSessionsButton } from './RevokeUserSessionsButton'

const EMAIL = 'anna@centralpark.gr'

function renderButton() {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>
        <RevokeUserSessionsButton id="u1" email={EMAIL} />
      </ToastProvider>
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

const dialog = () => screen.getByRole('dialog')
const confirmButton = () => within(dialog()).getByRole('button', { name: 'Revoke sessions' })

beforeEach(() => {
  refresh.mockReset()
  revokeUserSessionsAction.mockReset().mockResolvedValue({ ok: true })
})

afterEach(cleanup)

describe('RevokeUserSessionsButton', () => {
  it('asks first, naming the account, and does nothing until confirmed', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Revoke sessions' }))

    expect(within(dialog()).getByText(new RegExp(EMAIL))).toBeInTheDocument()
    expect(revokeUserSessionsAction).not.toHaveBeenCalled()
  })

  it('revokes without a reason, closes, toasts and refreshes the page', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Revoke sessions' }))
    await user.click(confirmButton())

    expect(revokeUserSessionsAction).toHaveBeenCalledWith('u1', '')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText('Sessions revoked')).toBeInTheDocument()
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('passes a typed reason through, trimmed', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Revoke sessions' }))
    await user.type(within(dialog()).getByLabelText(/Reason/), '  lost laptop  ')
    await user.click(confirmButton())

    expect(revokeUserSessionsAction).toHaveBeenCalledWith('u1', 'lost laptop')
  })

  it('will not submit a reason too short to mean anything', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Revoke sessions' }))
    await user.type(within(dialog()).getByLabelText(/Reason/), 'no')

    expect(confirmButton()).toBeDisabled()
  })

  it('keeps the dialog open with the refusal when the API says no', async () => {
    revokeUserSessionsAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Revoke sessions' }))
    await user.click(confirmButton())

    expect(
      await within(dialog()).findByText('You do not have permission to do this.'),
    ).toBeInTheDocument()
    expect(refresh).not.toHaveBeenCalled()
  })
})
