'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

interface PageTransitionOverlayContextValue {
  cover: () => void
  /** Lifts the cover; true when one was up, i.e. this page was arrived at from an auth exit. */
  reveal: () => boolean
}

const PageTransitionOverlayContext = createContext<PageTransitionOverlayContextValue | null>(null)

// Must match .page-transition-cover--revealing in globals.css. Short, because the page
// underneath runs its own entrance (shell, skeletons, content) and should be seen doing it.
const REVEAL_DURATION_MS = 260

export function PageTransitionOverlayProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false)
  const [covered, setCovered] = useState(false)
  const [revealing, setRevealing] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const coveredRef = useRef(false)
  const liftingRef = useRef(false)

  const cover = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    coveredRef.current = true
    liftingRef.current = false
    setRevealing(false)
    setVisible(true)
    requestAnimationFrame(() => setCovered(true))
  }, [])

  // Stays true until the cover is fully gone, so a remounting caller (StrictMode, or the shell
  // remounting while it lifts) still learns it arrived from an auth exit.
  const reveal = useCallback(() => {
    if (!coveredRef.current) return false
    if (liftingRef.current) return true
    liftingRef.current = true
    // Two frames: the first commits the new route, the second is the one that gets painted, so
    // the cover never lifts off a half-styled frame.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // A new cover() since this was scheduled wins.
        if (!liftingRef.current) return
        setRevealing(true)
        setCovered(false)
        timeoutRef.current = setTimeout(() => {
          coveredRef.current = false
          liftingRef.current = false
          setVisible(false)
          setRevealing(false)
        }, REVEAL_DURATION_MS)
      }),
    )
    return true
  }, [])

  const value = useMemo(() => ({ cover, reveal }), [cover, reveal])

  return (
    <PageTransitionOverlayContext.Provider value={value}>
      {children}
      <div
        aria-hidden="true"
        className={`page-transition-cover${covered ? ' page-transition-cover--covered' : ''}${
          revealing ? ' page-transition-cover--revealing' : ''
        }`}
        hidden={!visible}
      />
    </PageTransitionOverlayContext.Provider>
  )
}

export function usePageTransitionOverlay(): PageTransitionOverlayContextValue {
  const ctx = useContext(PageTransitionOverlayContext)
  if (!ctx) {
    throw new Error('usePageTransitionOverlay must be used within PageTransitionOverlayProvider')
  }
  return ctx
}
