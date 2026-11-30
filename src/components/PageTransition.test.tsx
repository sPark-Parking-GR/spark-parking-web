// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render } from '@testing-library/react'
import { StrictMode, useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PageTransitionOverlayProvider, usePageTransitionOverlay } from './PageTransitionOverlay'
import { PageTransitionReveal } from './PageTransitionReveal'

const coverEl = () => document.querySelector('.page-transition-cover') as HTMLElement
const shellEl = () => document.querySelector('.dashboard-shell') as HTMLElement

function CoverOnMount() {
  const { cover } = usePageTransitionOverlay()
  useEffect(() => cover(), [cover])
  return null
}

function renderArrival(covered: boolean) {
  const view = render(
    <PageTransitionOverlayProvider>
      {covered ? <CoverOnMount /> : null}
    </PageTransitionOverlayProvider>,
  )
  act(() => {
    vi.advanceTimersByTime(20)
  })
  view.rerender(
    <PageTransitionOverlayProvider>
      <div className="dashboard-shell">
        <PageTransitionReveal />
      </div>
    </PageTransitionOverlayProvider>,
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame'] })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('page transition', () => {
  it('lifts the cover within a few frames and plays the shell arrival after an auth exit', () => {
    renderArrival(true)
    expect(coverEl()).toHaveClass('page-transition-cover--covered')
    expect(shellEl()).toHaveAttribute('data-arriving', 'true')

    act(() => {
      vi.advanceTimersByTime(40)
    })
    expect(coverEl()).not.toHaveClass('page-transition-cover--covered')
    expect(coverEl()).toHaveClass('page-transition-cover--revealing')

    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(coverEl()).not.toBeVisible()

    act(() => {
      vi.advanceTimersByTime(900)
    })
    expect(shellEl()).not.toHaveAttribute('data-arriving')
  })

  it('still reports the arrival to an effect that runs twice (StrictMode)', () => {
    const view = render(
      <StrictMode>
        <PageTransitionOverlayProvider>
          <CoverOnMount />
        </PageTransitionOverlayProvider>
      </StrictMode>,
    )
    act(() => {
      vi.advanceTimersByTime(20)
    })
    view.rerender(
      <StrictMode>
        <PageTransitionOverlayProvider>
          <div className="dashboard-shell">
            <PageTransitionReveal />
          </div>
        </PageTransitionOverlayProvider>
      </StrictMode>,
    )
    expect(shellEl()).toHaveAttribute('data-arriving', 'true')
  })

  it('gives a plain load no arrival', () => {
    renderArrival(false)
    expect(shellEl()).not.toHaveAttribute('data-arriving')
    expect(coverEl()).not.toBeVisible()
  })
})
