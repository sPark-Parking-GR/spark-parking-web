'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { changeOperatorMemberRoleAction } from '@/lib/operator-member-actions'
import type { OperatorMemberRole } from '@/lib/operator-member-actions'

interface Props {
  operatorId: string
  userId: string
  email: string
  currentRole: OperatorMemberRole
}

export function ChangeMemberRoleButton({ operatorId, userId, email, currentRole }: Props) {
  const t = useTranslations('onboarding.detail.members.changeRole')
  const tRole = useTranslations('onboarding.detail.members.roleOptions')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const roleId = useId()
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<OperatorMemberRole>(currentRole)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await changeOperatorMemberRoleAction(operatorId, userId, role)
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
        className="pt-btn pt-btn--sm"
        onClick={() => {
          setRole(currentRole)
          setError(null)
          setOpen(true)
        }}
      >
        {t('trigger')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('modalTitle', { email })}>
        <div className="pt-stack">
          <Field id={roleId} label={t('roleLabel')}>
            <select
              id={roleId}
              className="pt-select"
              value={role}
              onChange={(e) => setRole(e.target.value as OperatorMemberRole)}
              disabled={pending}
            >
              <option value="STAFF">{tRole('STAFF')}</option>
              <option value="ADMIN">{tRole('ADMIN')}</option>
            </select>
          </Field>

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
            disabled={pending || role === currentRole}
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
