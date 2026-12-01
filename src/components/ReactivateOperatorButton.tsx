'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Notice } from './portal/Notice'
import { reactivateOperatorAction } from '@/lib/operator-actions'
import type { OperatorActionResult } from '@/lib/operator-actions'

interface Props {
  id: string
  icon?: ReactNode
  size?: 'sm' | 'md'
}

const INITIAL_STATE: OperatorActionResult = { ok: true }

function ConfirmButton() {
  const t = useTranslations('onboarding')
  const { pending } = useFormStatus()
  return (
    <button type="submit" className="pt-btn pt-btn--pri" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner size={15} />
          {t('reactivate.reactivating')}
        </>
      ) : (
        t('reactivate.confirm')
      )}
    </button>
  )
}

export function ReactivateOperatorButton({ id, icon, size = 'sm' }: Props) {
  const t = useTranslations('onboarding')
  const [open, setOpen] = useState(false)
  const [state, formAction] = useActionState(reactivateOperatorAction, INITIAL_STATE)

  return (
    <>
      <button
        type="button"
        className={`pt-btn${size === 'sm' ? ' pt-btn--sm' : ''}`}
        onClick={() => setOpen(true)}
      >
        {icon}
        {t('reactivate.trigger')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('reactivate.modalTitle')}>
        <p className="pt-modal__text">{t('reactivate.modalText')}</p>
        {!state.ok ? (
          <Notice tone="bad" role="alert">
            {state.detail ?? t(state.errorKey)}
          </Notice>
        ) : null}
        <form action={formAction} className="pt-modal__foot">
          <input type="hidden" name="id" value={id} />
          <button type="button" className="pt-btn" onClick={() => setOpen(false)}>
            {t('actions.cancel')}
          </button>
          <ConfirmButton />
        </form>
      </Modal>
    </>
  )
}
