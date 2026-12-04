// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const refresh = vi.hoisted(() => vi.fn())
const resetUserMfaAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('@/lib/identity-actions', () => ({ resetUserMfaAction }))

import { ResetUserMfaButton } from './ResetUserMfaButton'

const EMAIL = 'anna@centralpark.gr'

function renderButton() {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>
        <ResetUserMfaButton id="u1" email={EMAIL} />
      </ToastProvider>
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

const dialog = () => screen.getByRole('dialog')
const confirmButton = () => within(dialog()).getByRole('button', { name: 'Reset' })

beforeEach(() => {
  refresh.mockReset()
  resetUserMfaAction.mockReset().mockResolvedValue({ ok: true })
})

afterEach(cleanup)

describe('ResetUserMfaButton', () => {
  it('names the account and what happens to it before anything is done', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Reset two-step verification' }))

    expect(dialog()).toHaveTextContent(EMAIL)
    expect(dialog()).toHaveTextContent('signed out on every device')
    expect(resetUserMfaAction).not.toHaveBeenCalled()
  })

  it('resets the account named by the page, with the reason, and refreshes', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Reset two-step verification' }))
    await user.type(within(dialog()).getByRole('textbox'), 'lost phone')
    await user.click(confirmButton())

    expect(resetUserMfaAction).toHaveBeenCalledWith('u1', 'lost phone')
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('will not send a stub of a reason', async () => {
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Reset two-step verification' }))
    await user.type(within(dialog()).getByRole('textbox'), 'no')

    expect(confirmButton()).toBeDisabled()
  })

  it('keeps the dialog open with the refusal', async () => {
    resetUserMfaAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = renderButton()

    await user.click(screen.getByRole('button', { name: 'Reset two-step verification' }))
    await user.click(confirmButton())

    expect(await within(dialog()).findByRole('alert')).toBeInTheDocument()
    expect(refresh).not.toHaveBeenCalled()
  })
})
