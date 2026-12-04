'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Field, describedBy } from './portal/Field'
import { Notice } from './portal/Notice'
import { rejectRequestAction } from '@/lib/lifecycle-actions'

interface Props {
  id: string
  resourceLabel: string
}

export function RejectRequestButton({ id, resourceLabel }: Props) {
  const t = useTranslations('adminLifecycle.approvals.reject')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const reasonInvalid = reason.trim().length === 0
  const fieldId = `reject-reason-${id}`
  const hint = reasonInvalid ? tCommon('validation.reasonRequired') : undefined

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await rejectRequestAction(id, reason.trim())
      if (!result.ok) {
        setError(result.detail ?? tCommon(result.errorKey))
        return
      }
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--sm pt-btn--danger-soft"
        onClick={() => setOpen(true)}
      >
        {t('trigger')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('modalTitle')}>
        <p className="pt-modal__text">{t('body', { resource: resourceLabel })}</p>

        <Field id={fieldId} label={t('reasonLabel')} help={hint}>
          <textarea
            id={fieldId}
            className="pt-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={tCommon('reasonPlaceholder')}
            disabled={pending}
            aria-describedby={describedBy(fieldId, { help: hint })}
          />
        </Field>

        {error ? (
          <Notice tone="bad" role="alert">
            {error}
          </Notice>
        ) : null}

        <div className="pt-modal__foot">
          <button
            type="button"
            className="pt-btn"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            {tCommon('cancel')}
          </button>
          <button
            type="button"
            className="pt-btn pt-btn--danger"
            disabled={pending || reasonInvalid}
            aria-busy={pending ? true : undefined}
            onClick={submit}
          >
            {pending ? (
              <>
                <Spinner size={15} />
                {t('confirming')}
              </>
            ) : (
              t('confirm')
            )}
          </button>
        </div>
      </Modal>
    </>
  )
}
