'use client'

import { useEffect } from 'react'
import { usePageTransitionOverlay } from './PageTransitionOverlay'

// Long enough for the staggered shell entrance in dashboard-shell.css to finish.
const ARRIVAL_MS = 900

/**
 * Mounted inside the dashboard shell. If a page-transition cover is up (set by an auth flow
 * before navigating here), it lifts it as soon as the shell has painted and marks the shell as
 * arriving, so the sidebar, header and content play their entrance in view rather than under
 * the cover. A plain load or in-app navigation has no cover and gets no entrance.
 */
export function PageTransitionReveal() {
  const { reveal } = usePageTransitionOverlay()

  useEffect(() => {
    if (!reveal()) return
    const shell = document.querySelector<HTMLElement>('.dashboard-shell')
    if (!shell) return
    shell.dataset.arriving = 'true'
    const timer = setTimeout(() => delete shell.dataset.arriving, ARRIVAL_MS)
    return () => {
      clearTimeout(timer)
      delete shell.dataset.arriving
    }
  }, [reveal])

  return null
}
