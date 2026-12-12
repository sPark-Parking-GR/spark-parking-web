'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Notice } from './portal/Notice'
import { removeOperatorMemberAction } from '@/lib/operator-member-actions'

interface Props {
  operatorId: string
  userId: string
  email: string
}

export function RemoveMemberButton({ operatorId, userId, email }: Props) {
  const t = useTranslations('onboarding.detail.members.remove')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await removeOperatorMemberAction(operatorId, userId)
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
        <p className="pt-modal__text">{t('body', { email })}</p>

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
