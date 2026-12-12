// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { PageTransitionOverlayProvider, usePageTransitionOverlay } from '../PageTransitionOverlay'
import { TwoStepSetupShell } from './TwoStepSetupShell'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

vi.mock('@/lib/mfa-sign-in-actions', () => ({
  startTwoStepSetupAction: vi.fn(() => new Promise(() => {})),
  confirmTwoStepSetupAction: vi.fn(),
}))

const coverEl = () => document.querySelector('.page-transition-cover') as HTMLElement

function CoverOnMount() {
  const { cover } = usePageTransitionOverlay()
  useEffect(() => cover(), [cover])
  return null
}

describe('TwoStepSetupShell', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('lifts the cover a sign-in put up, since this auth page has no dashboard shell to do it', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <PageTransitionOverlayProvider>
          <CoverOnMount />
          <TwoStepSetupShell />
        </PageTransitionOverlayProvider>
      </NextIntlClientProvider>,
    )
    expect(coverEl()).not.toHaveAttribute('hidden')

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(coverEl()).toHaveAttribute('hidden')
  })
})
