'use client'

import { useEffect, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { requestUpgradeAction } from '@/lib/operator-subscription-actions'
import type { OperatorPlanSummary } from '@/lib/operator-subscription-api'

interface Props {
  plan: OperatorPlanSummary | null
  onClose: () => void
}

export function UpgradeRequestModal({ plan, onClose }: Props) {
  const t = useTranslations('billing')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!plan) return
    setMessage('')
    setError(null)
    setSent(false)
  }, [plan])

  if (!plan) return null

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await requestUpgradeAction(plan.id, message)
      if (!result.ok) {
        setError(result.detail ?? t(result.errorKey))
        return
      }
      setSent(true)
    })
  }

  return (
    <Modal open onClose={onClose} title={t('upgrade.title', { plan: plan.name })}>
      {sent ? (
        <>
          <Notice tone="good" role="status">
            {t('upgrade.sent')}
          </Notice>
          <p className="pt-modal__text">{t('upgrade.sentDetail')}</p>
          <div className="pt-modal__foot">
            <button type="button" className="pt-btn pt-btn--pri" onClick={onClose}>
              {t('upgrade.done')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="pt-modal__text">{t('upgrade.body')}</p>

          <Field id="upgrade-message" label={t('upgrade.messageLabel')}>
            <textarea
              id="upgrade-message"
              className="pt-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('upgrade.messagePlaceholder')}
              disabled={pending}
            />
          </Field>

          {error ? (
            <Notice tone="bad" role="alert">
              {error}
            </Notice>
          ) : null}

          <div className="pt-modal__foot">
            <button type="button" className="pt-btn" onClick={onClose} disabled={pending}>
              {t('upgrade.cancel')}
            </button>
            <button
              type="button"
              className="pt-btn pt-btn--pri"
              disabled={pending}
              aria-busy={pending ? true : undefined}
              onClick={submit}
            >
              {pending ? (
                <>
                  <Spinner size={16} />
                  {t('upgrade.sending')}
                </>
              ) : (
                t('upgrade.submit')
              )}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
