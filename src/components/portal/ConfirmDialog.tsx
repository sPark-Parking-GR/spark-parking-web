'use client'

import type { ReactNode } from 'react'
import { Modal } from '@/components/Modal'
import { Spinner } from '@/components/Spinner'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  text?: string
  /** Controls between the copy and the buttons, e.g. a role select. */
  children?: ReactNode
  /** Result banner under the controls: a `Notice` for a refusal. */
  notice?: ReactNode
  wide?: boolean
  cancelLabel: string
  confirmLabel: string
  pendingLabel: string
  tone?: 'pri' | 'danger'
  onConfirm: () => void
  /** While true the dialog cannot be dismissed: Cancel, Escape and the backdrop do nothing. */
  pending?: boolean
  confirmDisabled?: boolean
}

function dismissNever() {}

/**
 * Confirm pattern for resend / revoke / remove: copy, optional controls, Cancel + confirm.
 * Drive it with `useConfirmAction` so success closes it with a toast and failure keeps it open.
 */
export function ConfirmDialog({
  open,
  onClose,
  title,
  text,
  children,
  notice,
  wide,
  cancelLabel,
  confirmLabel,
  pendingLabel,
  tone = 'pri',
  onConfirm,
  pending = false,
  confirmDisabled,
}: Props) {
  const dismiss = pending ? dismissNever : onClose

  return (
    <Modal open={open} onClose={dismiss} title={title} wide={wide}>
      {text ? <p className="pt-modal__text">{text}</p> : null}
      {children || notice ? (
        <div className="pt-stack">
          {children}
          {notice}
        </div>
      ) : null}
      <div className="pt-modal__foot">
        <button type="button" className="pt-btn" onClick={dismiss} disabled={pending}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`pt-btn ${tone === 'danger' ? 'pt-btn--danger' : 'pt-btn--pri'}`}
          disabled={pending || confirmDisabled}
          aria-busy={pending ? true : undefined}
          onClick={onConfirm}
        >
          {pending ? (
            <>
              <Spinner size={15} />
              {pendingLabel}
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </Modal>
  )
}
