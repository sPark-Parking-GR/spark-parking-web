'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import { searchPaletteRecords } from '@/lib/palette-actions'
import type { PaletteRecord } from '@/lib/palette-actions'

export const MIN_RECORD_QUERY = 2
export const MAX_QUERY = 80
export const RECORD_DEBOUNCE_MS = 200

export type RecordsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; records: PaletteRecord[] }
  | { status: 'error' }

const TEXT_TARGET = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

function typingIn(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TEXT_TARGET) !== null
}

/**
 * Ctrl/⌘+K toggles the palette anywhere; `/` opens it when focus is not in a text field. Neither
 * fires over another open dialog, so a confirm or the unsaved-changes prompt keeps the keyboard.
 */
export function usePaletteShortcut(open: boolean, setOpen: (open: boolean) => void): void {
  const state = useRef({ open, setOpen })
  useEffect(() => {
    state.current = { open, setOpen }
  }, [open, setOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey) return
      const { open: isOpen, setOpen: set } = state.current
      if (!isOpen && document.querySelector('[aria-modal="true"]')) return
      const combo = (event.ctrlKey || event.metaKey) && !event.shiftKey
      if (combo && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        set(!isOpen)
        return
      }
      if (event.key === '/' && !combo && !isOpen && !typingIn(event.target)) {
        event.preventDefault()
        set(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}

function subscribeNever(): () => void {
  return () => {}
}

function readApplePlatform(): boolean {
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)
}

/** Whether the shortcut hint should read ⌘ rather than Ctrl. False on the server. */
export function useApplePlatform(): boolean {
  return useSyncExternalStore(subscribeNever, readApplePlatform, () => false)
}

const FOCUSABLE =
  'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"])'

/**
 * Keeps Tab inside the dialog that holds `anchor`. Listens on that dialog rather than the
 * document so a second dialog opened over it (the unsaved-changes prompt) keeps its own focus.
 */
export function useFocusTrap(anchor: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const dialog = active ? anchor.current?.closest<HTMLElement>('[role="dialog"]') : null
    if (!dialog) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    dialog.addEventListener('keydown', onKey)
    return () => dialog.removeEventListener('keydown', onKey)
  }, [anchor, active])
}

/**
 * Debounced record search through the server action. Server actions cannot be aborted, so a
 * response is dropped unless it answers the latest query.
 */
export function usePaletteRecords(query: string, enabled: boolean): RecordsState {
  const term = query.trim()
  const searching = enabled && term.length >= MIN_RECORD_QUERY && term.length <= MAX_QUERY
  const [result, setResult] = useState<{ term: string; state: RecordsState } | null>(null)
  const latest = useRef(0)

  useEffect(() => {
    const request = ++latest.current
    if (!searching) return
    const timer = setTimeout(() => {
      const settle = (state: RecordsState) => {
        if (request === latest.current) setResult({ term, state })
      }
      searchPaletteRecords(term).then(
        (res) =>
          settle(
            res.ok
              ? { status: 'done', records: res.records }
              : // A role with no record search (e.g. staff) is refused by design, not a failure.
                res.error === 'forbidden'
                ? { status: 'done', records: [] }
                : { status: 'error' },
          ),
        () => settle({ status: 'error' }),
      )
    }, RECORD_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searching, term])

  if (!searching) return { status: 'idle' }
  return result?.term === term ? result.state : { status: 'loading' }
}
