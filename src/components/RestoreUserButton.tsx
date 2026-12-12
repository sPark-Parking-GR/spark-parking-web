'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Notice } from './portal/Notice'
import { TextareaField } from './portal/TextareaField'
import { restoreUserAction } from '@/lib/identity-actions'

interface Props {
  id: string
  icon?: ReactNode
  size?: 'sm' | 'md'
}

export function RestoreUserButton({ id, icon, size = 'sm' }: Props) {
  const t = useTranslations('adminUsers.detail.restore')
  const tUsers = useTranslations('adminUsers')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const reasonId = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await restoreUserAction(id, reason.trim() || undefined)
      if (!result.ok) {
        setError(result.detail ?? tUsers(result.errorKey))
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
        className={`pt-btn${size === 'sm' ? ' pt-btn--sm' : ''}`}
        onClick={() => setOpen(true)}
      >
        {icon}
        {t('trigger')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('modalTitle')}>
        <p className="pt-modal__text">{t('modalText')}</p>

        <div className="pt-stack">
          <TextareaField
            id={reasonId}
            label={t('reasonLabel')}
            value={reason}
            onChange={setReason}
            placeholder={tCommon('reasonPlaceholder')}
            disabled={pending}
          />

          {error ? (
            <Notice tone="bad" role="alert">
              {error}
            </Notice>
          ) : null}
        </div>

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
            className="pt-btn pt-btn--pri"
            disabled={pending}
            aria-busy={pending}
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
