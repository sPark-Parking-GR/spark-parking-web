'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ConfirmDialog } from './ConfirmDialog'

type Attempt = { kind: 'link'; href: string } | { kind: 'history' }

function internalHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(anchor instanceof HTMLAnchorElement)) return null
  if (anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return null
  const url = new URL(anchor.href, window.location.href)
  if (url.origin !== window.location.origin) return null
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null
  }
  // A path such as `//evil.example` would read as protocol-relative once handed to the router.
  if (url.pathname.startsWith('//')) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/**
 * Warns before unsaved edits are lost: a native prompt on reload / tab close, and the shared
 * "Leave without saving?" dialog for in-app navigation (any link click, browser back). The App
 * Router has no route-change events, so links are caught at the document in the capture phase,
 * and Back is caught through a duplicate history entry pushed while armed. Render the returned
 * dialog next to the form; the guard disarms as soon as `dirty` turns false.
 */
export function useUnsavedChangesGuard(dirty: boolean): ReactNode {
  const t = useTranslations('portal.unsaved')
  const router = useRouter()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const entryPushed = useRef(false)
  const swallowPops = useRef(0)
  const leavingByHistory = useRef(false)

  useEffect(() => {
    if (!dirty) return

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    const onClick = (event: MouseEvent) => {
      const href = internalHref(event)
      if (!href) return
      event.preventDefault()
      event.stopPropagation()
      setAttempt({ kind: 'link', href })
    }
    const onPopState = (event: PopStateEvent) => {
      if (leavingByHistory.current) {
        leavingByHistory.current = false
        return
      }
      event.stopImmediatePropagation()
      if (swallowPops.current > 0) {
        swallowPops.current -= 1
        return
      }
      entryPushed.current = false
      setAttempt({ kind: 'history' })
    }

    if (!entryPushed.current) {
      window.history.pushState(window.history.state, '', window.location.href)
      entryPushed.current = true
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPopState, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPopState, true)
    }
  }, [dirty])

  // Not part of the effect above: unmounting after a redirect must leave history alone.
  useEffect(() => {
    if (dirty || !entryPushed.current) return
    entryPushed.current = false
    window.addEventListener('popstate', (event) => event.stopImmediatePropagation(), {
      capture: true,
      once: true,
    })
    window.history.back()
  }, [dirty])

  const stay = () => {
    if (attempt?.kind === 'history') {
      swallowPops.current += 1
      entryPushed.current = true
      window.history.go(1)
    }
    setAttempt(null)
  }

  const leave = () => {
    const target = attempt
    setAttempt(null)
    if (target?.kind === 'link') {
      entryPushed.current = false
      router.replace(target.href)
    } else if (target?.kind === 'history') {
      leavingByHistory.current = true
      window.history.go(-1)
    }
  }

  return (
    <ConfirmDialog
      open={attempt !== null}
      onClose={stay}
      title={t('title')}
      text={t('text')}
      cancelLabel={t('stay')}
      confirmLabel={t('leave')}
      pendingLabel={t('leave')}
      tone="danger"
      onConfirm={leave}
    />
  )
}
