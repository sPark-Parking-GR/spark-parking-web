// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const refresh = vi.fn()

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('@/components/DashboardLoading', () => ({
  useDashboardLoading: () => ({ setLoading: vi.fn() }),
}))

import { LiveRefresher } from './LiveRefresher'

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
  document.dispatchEvent(new Event('visibilitychange'))
}

const mount = () =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <LiveRefresher generatedAt="2026-12-04T10:15:30.000Z" />
    </NextIntlClientProvider>,
  )

beforeEach(() => {
  vi.useFakeTimers()
  refresh.mockReset()
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('LiveRefresher', () => {
  it('shows it is live and when the data was built', () => {
    mount()
    expect(screen.getByText('Live')).toBeInTheDocument()
    expect(screen.getByText(/^Updated \d\d:\d\d:\d\d$/)).toBeInTheDocument()
  })

  it('refreshes every 30 seconds while the tab is visible', () => {
    mount()
    act(() => void vi.advanceTimersByTime(29_000))
    expect(refresh).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1_000))
    expect(refresh).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(60_000))
    expect(refresh).toHaveBeenCalledTimes(3)
  })

  it('stops while the tab is hidden and refreshes at once on return', () => {
    mount()
    act(() => setVisibility('hidden'))
    act(() => void vi.advanceTimersByTime(120_000))
    expect(refresh).not.toHaveBeenCalled()

    act(() => setVisibility('visible'))
    expect(refresh).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(30_000))
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('stops its timer when it unmounts', () => {
    const view = mount()
    view.unmount()
    act(() => void vi.advanceTimersByTime(90_000))
    expect(refresh).not.toHaveBeenCalled()
  })
})
