'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { TextareaField } from './portal/TextareaField'
import { assignUserRoleAction } from '@/lib/identity-actions'
import { ASSIGNABLE_IDENTITY_ROLES } from '@/lib/identity-types'
import type { AssignableIdentityRole, IdentityRole } from '@/lib/identity-types'

interface Props {
  id: string
  email: string
  // The full account role, which may be an operator-derived role (OPERATOR_STAFF /
  // OPERATOR_ADMIN) that this form cannot select directly — those fall back to the
  // ASSIGNABLE_IDENTITY_ROLES member that already resolves to them (USER), since granting
  // no platform role is what keeps the operator-derived role in place server-side.
  currentRole: IdentityRole
}

function toAssignable(role: IdentityRole): AssignableIdentityRole {
  return role === 'PLATFORM_ADMIN' || role === 'SUPER_ADMIN' ? role : 'USER'
}

export function AssignUserRoleButton({ id, email, currentRole }: Props) {
  const t = useTranslations('adminUsers.detail.role')
  const tRole = useTranslations('adminUsers.role')
  const tUsers = useTranslations('adminUsers')
  const tCommon = useTranslations('adminLifecycle')
  const router = useRouter()
  const roleId = useId()
  const reasonId = useId()
  const initialRole = toAssignable(currentRole)
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<AssignableIdentityRole>(initialRole)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const reasonInvalid = reason.trim().length < 3

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const result = await assignUserRoleAction(id, role, reason.trim())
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
        className="pt-btn pt-btn--sm"
        onClick={() => {
          setRole(initialRole)
          setReason('')
          setError(null)
          setOpen(true)
        }}
      >
        {t('trigger')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('modalTitle')}>
        <p className="pt-modal__text">{t('modalText', { email })}</p>

        <div className="pt-stack">
          <Field id={roleId} label={t('roleLabel')}>
            <select
              id={roleId}
              className="pt-select"
              value={role}
              onChange={(e) => setRole(e.target.value as AssignableIdentityRole)}
              disabled={pending}
            >
              {ASSIGNABLE_IDENTITY_ROLES.map((r) => (
                <option key={r} value={r}>
                  {tRole(r)}
                </option>
              ))}
            </select>
          </Field>

          <TextareaField
            id={reasonId}
            label={t('reasonLabel')}
            required
            value={reason}
            onChange={setReason}
            placeholder={tCommon('reasonPlaceholder')}
            disabled={pending}
            invalid={reasonInvalid}
            invalidMessage={tCommon('validation.reasonRequired')}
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
            disabled={pending || reasonInvalid || role === initialRole}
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
