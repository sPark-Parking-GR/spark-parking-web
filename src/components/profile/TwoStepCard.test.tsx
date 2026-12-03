// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MfaStatus } from '@spark/types'
import messages from '../../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const replace = vi.hoisted(() => vi.fn())
const refresh = vi.hoisted(() => vi.fn())
const startOwnTwoStepSetupAction = vi.hoisted(() => vi.fn())
const confirmOwnTwoStepSetupAction = vi.hoisted(() => vi.fn())
const regenerateRecoveryCodesAction = vi.hoisted(() => vi.fn())
const disableTwoStepAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh, push: vi.fn() }) }))
vi.mock('@/lib/mfa-actions', () => ({
  startOwnTwoStepSetupAction,
  confirmOwnTwoStepSetupAction,
  regenerateRecoveryCodesAction,
  disableTwoStepAction,
}))

import { TwoStepCard } from './TwoStepCard'

const CODES = ['ABCDE-23456', 'FGHJK-34567']
const OFF: MfaStatus = {
  enabled: false,
  enabledAt: null,
  required: false,
  recoveryCodesRemaining: 0,
}
const ON: MfaStatus = {
  enabled: true,
  enabledAt: '2026-11-30T10:00:00.000Z',
  required: false,
  recoveryCodesRemaining: 7,
}

function renderCard(status: MfaStatus | null) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>
        <TwoStepCard status={status} />
      </ToastProvider>
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  replace.mockReset()
  refresh.mockReset()
  startOwnTwoStepSetupAction.mockReset().mockResolvedValue({
    ok: true,
    otpauthUri: 'otpauth://totp/sPark:a%40spark.gr?secret=JBSWY3DPEHPK3PXP',
    secret: 'JBSWY3DPEHPK3PXP',
  })
  confirmOwnTwoStepSetupAction.mockReset().mockResolvedValue({ ok: true, recoveryCodes: CODES })
  regenerateRecoveryCodesAction.mockReset().mockResolvedValue({ ok: true, recoveryCodes: CODES })
  disableTwoStepAction.mockReset().mockResolvedValue({ ok: true })
})

afterEach(cleanup)

describe('TwoStepCard', () => {
  it('sets the factor up from the profile, then sends the person to sign in again', async () => {
    const user = renderCard(OFF)
    expect(screen.getByText('Off')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Set up' }))
    await user.type(await screen.findByLabelText('6-digit code from the app'), '123456')
    await user.click(screen.getByRole('button', { name: 'Turn on' }))

    expect(await screen.findByText(/Sign in again with your password/)).toBeInTheDocument()
    await user.click(screen.getByLabelText('I have saved my recovery codes'))
    await user.click(screen.getByRole('button', { name: 'Sign in again' }))
    expect(replace).toHaveBeenCalledWith('/login')
  })

  it('reports when it is on, and how many recovery codes are left', () => {
    renderCard(ON)

    expect(screen.getByText('On')).toBeInTheDocument()
    expect(screen.getByText(/7 recovery codes left/)).toBeInTheDocument()
  })

  it('offers no way to turn off a factor the role requires', () => {
    renderCard({ ...ON, required: true })

    expect(screen.getByText('Required for your role')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Turn off' })).toBeNull()
    expect(screen.getByRole('button', { name: 'New recovery codes' })).toBeInTheDocument()
  })

  it('shows new recovery codes once a code from the app proves the request', async () => {
    const user = renderCard(ON)

    await user.click(screen.getByRole('button', { name: 'New recovery codes' }))
    const dialog = screen.getByRole('dialog')
    const generate = within(dialog).getByRole('button', { name: 'Generate' })
    expect(generate).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Code from the app'), '654321')
    await user.click(generate)

    expect(regenerateRecoveryCodesAction).toHaveBeenCalledWith('654321')
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2))
  })

  it('turns the factor off with a recovery code, and refreshes', async () => {
    const user = renderCard(ON)

    await user.click(screen.getByRole('button', { name: 'Turn off' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Use a recovery code instead' }))
    await user.type(within(dialog).getByLabelText('Recovery code'), 'abcde-23456')
    await user.click(within(dialog).getByRole('button', { name: 'Turn off' }))

    expect(disableTwoStepAction).toHaveBeenCalledWith({ recoveryCode: 'abcde-23456' })
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('keeps the dialog open with the reason when the code is refused', async () => {
    disableTwoStepAction.mockResolvedValue({ ok: false, errorKey: 'codeInvalid' })
    const user = renderCard(ON)

    await user.click(screen.getByRole('button', { name: 'Turn off' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Code from the app'), '000000')
    await user.click(within(dialog).getByRole('button', { name: 'Turn off' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent("That code didn't work.")
    expect(refresh).not.toHaveBeenCalled()
  })

  it('says so when the status could not be loaded', () => {
    renderCard(null)

    expect(screen.queryByRole('button', { name: 'Set up' })).toBeNull()
    expect(screen.getByText(messages.twoStep.card.loadError)).toBeInTheDocument()
  })
})
