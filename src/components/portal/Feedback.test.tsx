// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'

const replace = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
}))

import { ConfirmDialog } from './ConfirmDialog'
import { ToastProvider, useToast } from './Toast'
import { useConfirmAction } from './useConfirmAction'
import type { ConfirmOutcome } from './useConfirmAction'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

function renderApp(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  replace.mockReset()
  vi.restoreAllMocks()
})

function Row({ run }: { run: () => Promise<ConfirmOutcome> }) {
  const [mounted, setMounted] = useState(true)
  const action = useConfirmAction({
    successMessage: 'Invite revoked',
    run,
    onSuccess: () => setMounted(false),
  })
  if (!mounted) return <p>Row removed</p>
  return (
    <>
      <button type="button" onClick={action.openDialog}>
        Revoke
      </button>
      <ConfirmDialog
        {...action.dialogProps}
        title="Revoke invite"
        cancelLabel="Cancel"
        confirmLabel="Confirm revoke"
        pendingLabel="Revoking…"
      />
    </>
  )
}

describe('confirm action feedback contract', () => {
  it('closes on success and toasts, even though the row unmounts', async () => {
    const user = userEvent.setup()
    renderApp(<Row run={async () => ({ ok: true })} />)

    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await user.click(screen.getByRole('button', { name: 'Confirm revoke' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText('Row removed')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Invite revoked')
    expect(screen.getByRole('status')).toHaveClass('pt-toast--on')
  })

  it('stays open with the error and no toast on failure', async () => {
    const user = userEvent.setup()
    renderApp(<Row run={async () => ({ ok: false, error: 'Not allowed' })} />)

    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await user.click(screen.getByRole('button', { name: 'Confirm revoke' }))

    const dialog = await screen.findByRole('dialog', { name: 'Revoke invite' })
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Not allowed')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('keeps the dialog open under a warning when success needs a caveat', async () => {
    const user = userEvent.setup()
    renderApp(<Row run={async () => ({ ok: true, warning: 'Email not delivered' })} />)

    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await user.click(screen.getByRole('button', { name: 'Confirm revoke' }))

    const dialog = await screen.findByRole('dialog', { name: 'Revoke invite' })
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Email not delivered')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('cannot be dismissed while pending', async () => {
    const user = userEvent.setup()
    let finish: (outcome: ConfirmOutcome) => void = () => {}
    renderApp(<Row run={() => new Promise<ConfirmOutcome>((resolve) => (finish = resolve))} />)

    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await user.click(screen.getByRole('button', { name: 'Confirm revoke' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await act(async () => finish({ ok: false, error: 'Nope' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ToastProvider', () => {
  function Shower({ tone }: { tone?: 'good' | 'bad' }) {
    const { show } = useToast()
    return (
      <button type="button" onClick={() => show('Could not save', tone)}>
        Show
      </button>
    )
  }

  it('announces an error toast with the error tick', async () => {
    const user = userEvent.setup()
    renderApp(<Shower tone="bad" />)

    await user.click(screen.getByRole('button', { name: 'Show' }))

    expect(screen.getByRole('status')).toHaveTextContent('Could not save')
    expect(screen.getByRole('status').querySelector('.pt-toast__tick--bad')).not.toBeNull()
  })

  it('refuses to be used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Shower />)).toThrow('useToast must be used inside ToastProvider')
  })
})

function Editor({ dirty }: { dirty: boolean }) {
  const guard = useUnsavedChangesGuard(dirty)
  return (
    <>
      <a href="/dashboard/bookings">Bookings</a>
      <a href="/dashboard/bookings" target="_blank">
        Bookings in a new tab
      </a>
      <a href="https://example.com/">Elsewhere</a>
      <a href="/.//evil.example/">Protocol-relative path</a>
      {guard}
    </>
  )
}

describe('unsaved changes guard', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/dashboard/tariffs/1')
  })

  it('registers the native prompt only while dirty', () => {
    const { rerender } = renderApp(<Editor dirty={false} />)
    const clean = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(clean)
    expect(clean.defaultPrevented).toBe(false)

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <ToastProvider>
          <Editor dirty />
        </ToastProvider>
      </NextIntlClientProvider>,
    )
    const dirty = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(dirty)
    expect(dirty.defaultPrevented).toBe(true)
  })

  it('asks before an in-app link and stays when told to', async () => {
    const user = userEvent.setup()
    renderApp(<Editor dirty />)

    await user.click(screen.getByRole('link', { name: 'Bookings' }))
    const dialog = screen.getByRole('dialog', { name: 'Leave without saving?' })
    await user.click(within(dialog).getByRole('button', { name: 'Stay' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('leaves for the clicked link when confirmed', async () => {
    const user = userEvent.setup()
    renderApp(<Editor dirty />)

    await user.click(screen.getByRole('link', { name: 'Bookings' }))
    await user.click(screen.getByRole('button', { name: 'Leave' }))

    expect(replace).toHaveBeenCalledWith('/dashboard/bookings')
  })

  it('ignores modified clicks, new-tab, external and protocol-relative links', () => {
    renderApp(<Editor dirty />)

    for (const link of [
      screen.getByRole('link', { name: 'Bookings in a new tab' }),
      screen.getByRole('link', { name: 'Elsewhere' }),
      screen.getByRole('link', { name: 'Protocol-relative path' }),
    ]) {
      link.addEventListener('click', (event) => event.preventDefault())
      fireEvent.click(link)
    }
    const plain = screen.getByRole('link', { name: 'Bookings' })
    plain.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(plain, { ctrlKey: true })

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('disarms once the changes are saved', async () => {
    const user = userEvent.setup()
    const { rerender } = renderApp(<Editor dirty />)
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <ToastProvider>
          <Editor dirty={false} />
        </ToastProvider>
      </NextIntlClientProvider>,
    )

    const link = screen.getByRole('link', { name: 'Bookings' })
    link.addEventListener('click', (event) => event.preventDefault())
    await user.click(link)
    expect(screen.queryByRole('dialog')).toBeNull()

    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(false)
  })

  it('catches the browser Back button and steps back only when confirmed', async () => {
    const user = userEvent.setup()
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
    renderApp(<Editor dirty />)

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    const dialog = screen.getByRole('dialog', { name: 'Leave without saving?' })
    await user.click(within(dialog).getByRole('button', { name: 'Stay' }))
    expect(go).toHaveBeenLastCalledWith(1)

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(go).toHaveBeenCalledTimes(1)
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    expect(go).toHaveBeenLastCalledWith(-1)
  })
})
