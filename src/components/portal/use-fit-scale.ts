'use client'

import { useLayoutEffect, useRef } from 'react'

const MIN_SCALE = 0.72
const STEP = 0.005
const SLACK_PX = 4

/**
 * Zooms the element `content` points at down just far enough that its scroll box (`box`, a
 * `.pt-card--fit` body inside a `.pt-sticky--fit` panel) needs no scrollbar, never below
 * MIN_SCALE; past that the box scrolls. Where the panel has no height cap (the single-column
 * layout) the content stays at full size.
 */
export function useFitScale<B extends HTMLElement, C extends HTMLElement>() {
  const box = useRef<B>(null)
  const content = useRef<C>(null)

  useLayoutEffect(() => {
    const body = box.current
    const inner = content.current
    const panel = body?.closest<HTMLElement>('.pt-sticky--fit')
    const card = body?.parentElement
    if (!body || !inner || !panel || !card || typeof ResizeObserver === 'undefined') return

    let applied = 1
    const fit = () => {
      const cap = parseFloat(getComputedStyle(panel).maxHeight)
      let scale = 1
      if (Number.isFinite(cap)) {
        inner.style.zoom = '1'
        const natural = inner.offsetHeight
        const chrome = card.offsetHeight - body.offsetHeight
        const style = getComputedStyle(body)
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
        // Zoom rounds each line box to whole pixels, so leave a little slack below the cap.
        const room = cap - chrome - padding - SLACK_PX
        scale = natural > room ? Math.max(MIN_SCALE, Math.floor((room / natural) * 200) / 200) : 1
      }
      if (Math.abs(scale - applied) >= STEP || inner.style.zoom === '1') {
        applied = scale
        inner.style.zoom = scale === 1 ? '' : String(scale)
      }
    }

    const observer = new ResizeObserver(fit)
    observer.observe(panel)
    observer.observe(inner)
    window.addEventListener('resize', fit)
    fit()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [])

  return [box, content] as const
}
