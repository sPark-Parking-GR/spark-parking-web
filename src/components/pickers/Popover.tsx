'use client'

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

const GAP = 6
const EDGE = 8

interface Props {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  onClose: () => void
  /** Accessible name of the dialog. */
  label?: string
  /** Also close when focus moves anywhere outside the panel and its trigger. */
  closeOnFocusOut?: boolean
  className?: string
  onPointerEnter?: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerLeave?: (e: ReactPointerEvent<HTMLDivElement>) => void
  children: ReactNode
}

/** Floating panel anchored under (or over, when short of room) its trigger; portals to <body>. */
export function Popover({
  open,
  anchorRef,
  onClose,
  label,
  closeOnFocusOut,
  className,
  onPointerEnter,
  onPointerLeave,
  children,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  useEffect(() => {
    if (!open) return

    function place() {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const ph = panel?.offsetHeight ?? 0
      const pw = panel?.offsetWidth ?? rect.width

      const vh = window.innerHeight
      const below = vh - EDGE - (rect.bottom + GAP)
      const above = rect.top - GAP - EDGE
      // Below when it fits, else above when that fits, else whichever side has more room;
      // either way pushed back inside the viewport (the panel scrolls when even that is short).
      let top =
        ph <= below || (ph > above && below >= above) ? rect.bottom + GAP : rect.top - GAP - ph
      top = Math.max(EDGE, Math.min(top, vh - EDGE - ph))
      let left = rect.left
      if (left + pw > window.innerWidth - EDGE) {
        left = Math.max(EDGE, window.innerWidth - EDGE - pw)
      }
      setPos({ top, left })
    }

    place()
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => place())
    if (panelRef.current) resize?.observe(panelRef.current)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      resize?.disconnect()
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, anchorRef])

  useEffect(() => {
    if (!open) return

    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      onClose()
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      anchorRef.current?.focus()
      onClose()
    }

    function onFocusIn(e: FocusEvent) {
      const target = e.target as Node
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      onClose()
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKey)
    if (closeOnFocusOut) document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [open, onClose, anchorRef, closeOnFocusOut])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={panelRef}
      className={`pt-layer pt-popover${className ? ` ${className}` : ''}`}
      role="dialog"
      aria-label={label}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={{
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        visibility: pos ? 'visible' : 'hidden',
      }}
    >
      {children}
    </div>,
    document.body,
  )
}
