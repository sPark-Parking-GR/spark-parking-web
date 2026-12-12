'use client'

import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  titleAccessory?: ReactNode
  wide?: boolean
  children?: ReactNode
}

/**
 * Body content goes straight in as children: `.pt-modal__text` for copy, `.pt-modal__foot`
 * for the action row. Portals to <body>, so the overlay carries `.pt-layer` for the tokens.
 */
export function Modal({ open, onClose, title, titleAccessory, wide, children }: Props) {
  const t = useTranslations('portal.modal')
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="pt-layer pt-modal-overlay" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className={`pt-modal${wide ? ' pt-modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="pt-modal__head">
          <div className="pt-modal__title">
            <h2 id={titleId}>{title}</h2>
            {titleAccessory}
          </div>
          <button type="button" className="pt-ibtn" aria-label={t('close')} onClick={onClose}>
            <X size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
        <div className="pt-modal__body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
