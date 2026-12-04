'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { TextareaField } from './portal/TextareaField'
import { useConfirmAction } from './portal/useConfirmAction'
import { resetUserMfaAction } from '@/lib/identity-actions'

interface Props {
  id: string
  email: string
}

const REASON_MIN = 3

export function ResetUserMfaButton({ id, email }: Props) {
  const t = useTranslations('adminUsers.detail.mfa')
  const tUsers = useTranslations('adminUsers')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const reasonId = useId()
  const [reason, setReason] = useState('')

  const trimmed = reason.trim()
  const reasonInvalid = trimmed.length > 0 && trimmed.length < REASON_MIN

  const reset = useConfirmAction({
    successMessage: t('done'),
    onSuccess: () => router.refresh(),
    run: async () => {
      const result = await resetUserMfaAction(id, trimmed)
      if (result.ok) return { ok: true }
      return { ok: false, error: result.detail ?? tUsers(result.errorKey) }
    },
  })

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--danger-soft"
        onClick={() => {
          setReason('')
          reset.openDialog()
        }}
      >
        <ShieldOff size={16} strokeWidth={1.8} aria-hidden="true" />
        {t('trigger')}
      </button>

      <ConfirmDialog
        {...reset.dialogProps}
        title={t('modalTitle')}
        text={t('modalText', { email })}
        tone="danger"
        cancelLabel={tCommon('cancel')}
        confirmLabel={t('confirm')}
        pendingLabel={t('confirming')}
        confirmDisabled={reasonInvalid}
      >
        <TextareaField
          id={reasonId}
          label={tCommon('reasonOptionalLabel')}
          value={reason}
          onChange={setReason}
          placeholder={tCommon('reasonPlaceholder')}
          maxLength={500}
          disabled={reset.dialogProps.pending}
          invalid={reasonInvalid}
          invalidMessage={tUsers('errors.invalidReason')}
        />
      </ConfirmDialog>
    </>
  )
}
