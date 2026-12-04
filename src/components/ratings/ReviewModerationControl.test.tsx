// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const setReviewStatusAction = vi.hoisted(() => vi.fn())

vi.mock('@/lib/ratings-actions', () => ({ setReviewStatusAction }))

import { ReviewModerationControl } from './ReviewModerationControl'

function setup(initialStatus: 'PUBLISHED' | 'HIDDEN' = 'PUBLISHED') {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>
        <ReviewModerationControl reviewId="r1" initialStatus={initialStatus} />
      </ToastProvider>
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

const dialog = () => screen.getByRole('dialog')

beforeEach(() => setReviewStatusAction.mockReset().mockResolvedValue({ ok: true }))
afterEach(cleanup)

describe('ReviewModerationControl', () => {
  it('opens on a hidden review with the Hidden pill and Restore, as after a reload', () => {
    setup('HIDDEN')
    expect(screen.getByText('Hidden')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hide' })).toBeNull()
  })

  it('asks before hiding and does nothing until confirmed', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Hide' }))
    expect(dialog()).toHaveTextContent('Hide this review?')
    expect(setReviewStatusAction).not.toHaveBeenCalled()

    await user.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    expect(setReviewStatusAction).not.toHaveBeenCalled()
  })

  it('hides the review, then offers to restore it', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Hide' }))
    await user.type(within(dialog()).getByRole('textbox'), 'Abusive language')
    await user.click(within(dialog()).getByRole('button', { name: 'Hide' }))

    expect(setReviewStatusAction).toHaveBeenCalledWith('r1', 'HIDDEN', 'Abusive language')
    expect(await screen.findByRole('button', { name: 'Restore' })).toBeInTheDocument()
    expect(screen.getByText('Reason shown to the author: Abusive language')).toBeInTheDocument()
    expect(screen.getByText('Hidden')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Restore' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Restore' }))
    await waitFor(() => expect(setReviewStatusAction).toHaveBeenLastCalledWith('r1', 'PUBLISHED'))
  })

  it('will not hide without a reason of at least three characters', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Hide' }))
    const confirm = within(dialog()).getByRole('button', { name: 'Hide' })
    expect(confirm).toBeDisabled()

    await user.type(within(dialog()).getByRole('textbox'), 'ab')
    expect(confirm).toBeDisabled()
    expect(within(dialog()).getByText('Enter a reason of 3 to 500 characters.')).toBeInTheDocument()

    await user.type(within(dialog()).getByRole('textbox'), 'c')
    expect(confirm).toBeEnabled()
  })

  it('shows the API refusal of the reason on the field', async () => {
    setReviewStatusAction.mockResolvedValue({ ok: false, errorKey: 'errors.invalidReason' })
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Hide' }))
    await user.type(within(dialog()).getByRole('textbox'), 'Abusive language')
    await user.click(within(dialog()).getByRole('button', { name: 'Hide' }))

    expect(
      await within(dialog()).findByText(
        'The reason was not accepted. Check its length and try again.',
      ),
    ).toBeInTheDocument()
  })

  it('restores without asking for a reason', async () => {
    const user = setup('HIDDEN')
    await user.click(screen.getByRole('button', { name: 'Restore' }))
    expect(within(dialog()).queryByRole('textbox')).toBeNull()
    await user.click(within(dialog()).getByRole('button', { name: 'Restore' }))
    await waitFor(() => expect(setReviewStatusAction).toHaveBeenCalledWith('r1', 'PUBLISHED'))
  })

  it('keeps the dialog open with the refusal', async () => {
    setReviewStatusAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Hide' }))
    await user.type(within(dialog()).getByRole('textbox'), 'Abusive language')
    await user.click(within(dialog()).getByRole('button', { name: 'Hide' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('do not have permission')
    expect(screen.queryByText('Hidden')).toBeNull()
  })
})
