'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { TextareaField } from './portal/TextareaField'
import {
  eraseMobileUserAction,
  reactivateMobileUserAction,
  revokeMobileUserSessionsAction,
  suspendMobileUserAction,
} from '@/lib/mobile-user-actions'
import { MOBILE_REASON_MIN } from '@/lib/mobile-user-schema'
import type { MobileUserStatus } from '@/lib/mobile-user-schema'

type ActionKind = 'suspend' | 'reactivate' | 'revoke' | 'erase'

interface Props {
  id: string
  email: string
  status: MobileUserStatus
}

function availableActions(status: MobileUserStatus): ActionKind[] {
  switch (status) {
    case 'ACTIVE':
      return ['suspend', 'revoke', 'erase']
    case 'SUSPENDED':
      return ['reactivate', 'revoke', 'erase']
    case 'DEACTIVATED':
      return ['revoke', 'erase']
    case 'DELETED':
      return []
  }
}

export function MobileUserActions({ id, email, status }: Props) {
  const t = useTranslations('adminMobileUsers.detail.actions')
  const tErrors = useTranslations('adminMobileUsers')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const reasonId = useId()
  const confirmEmailId = useId()
  const [kind, setKind] = useState<ActionKind | null>(null)
  const [reason, setReason] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const actions = availableActions(status)
  if (actions.length === 0) return null

  const reasonInvalid = reason.trim().length < MOBILE_REASON_MIN
  const emailMismatch =
    kind === 'erase' && confirmEmail.trim().toLowerCase() !== email.trim().toLowerCase()

  const close = () => {
    setKind(null)
    setReason('')
    setConfirmEmail('')
    setError(null)
  }

  const open = (next: ActionKind) => {
    setReason('')
    setConfirmEmail('')
    setError(null)
    setKind(next)
  }

  const submit = () => {
    if (!kind) return
    setError(null)
    startTransition(async () => {
      const trimmed = reason.trim()
      const result =
        kind === 'suspend'
          ? await suspendMobileUserAction(id, trimmed)
          : kind === 'reactivate'
            ? await reactivateMobileUserAction(id, trimmed)
            : kind === 'revoke'
              ? await revokeMobileUserSessionsAction(id, trimmed)
              : await eraseMobileUserAction(id, trimmed, confirmEmail)
      if (!result.ok) {
        setError(
          result.detail
            ? `${tErrors(result.errorKey)} (${result.detail})`
            : tErrors(result.errorKey),
        )
        return
      }
      close()
      router.refresh()
    })
  }

  return (
    <>
      <div className="pt-cluster">
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            className={`pt-btn${action === 'reactivate' ? '' : ' pt-btn--danger-soft'}`}
            onClick={() => open(action)}
          >
            {t(`${action}.trigger`)}
          </button>
        ))}
      </div>

      {kind ? (
        <Modal open onClose={pending ? () => undefined : close} title={t(`${kind}.title`)}>
          <p className="pt-modal__text">{t(`${kind}.text`, { email })}</p>

          <div className="pt-stack">
            {kind === 'erase' ? <Notice tone="bad">{t('erase.irreversible')}</Notice> : null}

            <TextareaField
              id={reasonId}
              label={tCommon('reasonLabel')}
              required
              value={reason}
              onChange={setReason}
              placeholder={tCommon('reasonPlaceholder')}
              maxLength={500}
              disabled={pending}
              invalid={reasonInvalid}
              invalidMessage={tCommon('validation.reasonRequired')}
            />

            {kind === 'erase' ? (
              <Field id={confirmEmailId} label={t('erase.confirmEmailLabel', { email })}>
                <input
                  id={confirmEmailId}
                  className="pt-input"
                  type="text"
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={pending}
                />
              </Field>
            ) : null}

            {error ? (
              <Notice tone="bad" role="alert">
                {error}
              </Notice>
            ) : null}
          </div>

          <div className="pt-modal__foot">
            <button type="button" className="pt-btn" onClick={close} disabled={pending}>
              {tCommon('cancel')}
            </button>
            <button
              type="button"
              className={`pt-btn ${kind === 'reactivate' ? 'pt-btn--pri' : 'pt-btn--danger'}`}
              disabled={pending || reasonInvalid || emailMismatch}
              aria-busy={pending}
              onClick={submit}
            >
              {pending ? (
                <>
                  <Spinner size={15} />
                  {t('confirming')}
                </>
              ) : (
                t(`${kind}.confirm`)
              )}
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  )
}
