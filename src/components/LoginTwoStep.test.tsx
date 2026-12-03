// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'

const signInAction = vi.hoisted(() => vi.fn())
const verifyTwoStepAction = vi.hoisted(() => vi.fn())

vi.mock('@/lib/auth-actions', () => ({ signInAction }))
vi.mock('@/lib/mfa-sign-in-actions', () => ({ verifyTwoStepAction }))

import { LoginForm } from './LoginForm'

const EMAIL = 'admin@spark.gr'

function renderForm() {
  const onLoginSuccess = vi.fn()
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <LoginForm onLoginSuccess={onLoginSuccess} />
    </NextIntlClientProvider>,
  )
  return { onLoginSuccess, user: userEvent.setup() }
}

async function passPassword(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Work email'), EMAIL)
  await user.click(screen.getByRole('button', { name: /continue/i }))
  await user.type(await screen.findByLabelText('Password'), 'correct horse')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

const codeField = () => screen.findByLabelText('Authentication code')

describe('LoginForm with a second factor', () => {
  beforeEach(() => {
    signInAction.mockReset().mockResolvedValue({ ok: true, mfa: 'code' })
    verifyTwoStepAction.mockReset()
  })

  afterEach(cleanup)

  it('asks for the code on the same card after a correct password, and signs in with it', async () => {
    verifyTwoStepAction.mockResolvedValue({ ok: true, redirectTo: '/dashboard/bookings' })
    const { user, onLoginSuccess } = renderForm()

    await passPassword(user)
    const field = await codeField()
    expect(screen.queryByLabelText('Password')).toBeNull()
    expect(field).toHaveAttribute('autocomplete', 'one-time-code')
    expect(field).toHaveAttribute('inputmode', 'numeric')

    await user.type(field, '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(verifyTwoStepAction).toHaveBeenCalledWith({ code: '123456' })
    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalledWith('/dashboard/bookings'))
  })

  it('takes a recovery code instead, sent as one', async () => {
    verifyTwoStepAction.mockResolvedValue({ ok: true, redirectTo: '/dashboard' })
    const { user } = renderForm()

    await passPassword(user)
    await codeField()
    await user.click(screen.getByRole('button', { name: 'Use a recovery code instead' }))
    await user.type(screen.getByLabelText('Recovery code'), 'abcde-23456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(verifyTwoStepAction).toHaveBeenCalledWith({ recoveryCode: 'abcde-23456' })
  })

  it('keeps the person on the code step after a wrong code', async () => {
    verifyTwoStepAction.mockResolvedValue({ ok: false, errorKey: 'codeInvalid' })
    const { user, onLoginSuccess } = renderForm()

    await passPassword(user)
    await user.type(await codeField(), '000000')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("That code didn't work.")
    expect(await codeField()).toHaveValue('')
    expect(onLoginSuccess).not.toHaveBeenCalled()
  })

  it('sends the person back to the password when the sign-in expired', async () => {
    verifyTwoStepAction.mockResolvedValue({ ok: false, errorKey: 'challengeExpired' })
    const { user } = renderForm()

    await passPassword(user)
    await user.type(await codeField(), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('This sign-in has expired.')
  })

  it('counts down a lock instead of letting the person keep guessing', async () => {
    verifyTwoStepAction.mockResolvedValue({
      ok: false,
      errorKey: 'tooManyAttempts',
      retryAfter: 900,
    })
    const { user } = renderForm()

    await passPassword(user)
    await user.type(await codeField(), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByRole('button', { name: /Try again in 1[45]:/ })).toBeDisabled()
  })

  it('goes straight to the setup page for an account that must enrol', async () => {
    signInAction.mockResolvedValue({ ok: true, mfa: 'enroll', redirectTo: '/login/two-step' })
    const { user, onLoginSuccess } = renderForm()

    await passPassword(user)

    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalledWith('/login/two-step'))
    expect(screen.queryByLabelText('Authentication code')).toBeNull()
  })
})
