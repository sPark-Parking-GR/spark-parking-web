'use client'

import { useEffect, useRef, useState } from 'react'

const DEFAULT_WIDTH = 600
const DEFAULT_HEIGHT = 250

/**
 * The plot box's real pixel size. Charts draw their viewBox at this size so one SVG unit is
 * one CSS pixel: the pointer, the crosshair and the HTML tooltip then share one coordinate
 * space, which a fixed viewBox letterboxed inside a wider card does not.
 */
export function useChartSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT })
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (el.clientWidth > 0)
        setSize({ width: el.clientWidth, height: el.clientHeight || DEFAULT_HEIGHT })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

/** Index of the point nearest the pointer, for points spread evenly from `left` to `left + span`. */
export function nearestIndex(
  clientX: number,
  svg: SVGSVGElement,
  width: number,
  left: number,
  span: number,
  count: number,
): number {
  const rect = svg.getBoundingClientRect()
  const px = (clientX - rect.left) * (rect.width > 0 ? width / rect.width : 1)
  const idx = count <= 1 ? 0 : Math.round(((px - left) / span) * (count - 1))
  return Math.max(0, Math.min(count - 1, idx))
}
