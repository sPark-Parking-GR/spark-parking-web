'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const GAP = 12

interface Props {
  /** The crosshair's x, in pixels from the plot box's left edge. */
  x: number
  top?: number
  children: ReactNode
}

/**
 * A chart tooltip that sits beside the crosshair and flips to its other side when it would
 * leave the plot box; when neither side fits it centres on the line, kept inside the box.
 */
export function ChartTip({ x, top = 0, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    const box = el?.offsetParent
    if (!el || !(box instanceof HTMLElement)) return
    const w = el.offsetWidth
    const room = box.clientWidth
    const right = x + GAP
    const before = x - GAP - w
    setLeft(
      right + w <= room ? right : before >= 0 ? before : Math.max(0, Math.min(room - w, x - w / 2)),
    )
  }, [x, children])

  return (
    <div
      ref={ref}
      className="pt-chart__tip"
      style={{ left: left ?? x + GAP, top, visibility: left === null ? 'hidden' : undefined }}
      aria-hidden="true"
    >
      {children}
    </div>
  )
}
