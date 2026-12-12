'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { changeMemberRoleAction } from '@/lib/team-actions'
import { TEAM_MEMBER_ROLES } from '@/lib/team-types'
import type { TeamMemberRole } from '@/lib/team-types'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { Field } from './portal/Field'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

interface Props {
  operatorId: string
  userId: string
  email: string
  currentRole: TeamMemberRole
}

export function TeamChangeRoleButton({ operatorId, userId, email, currentRole }: Props) {
  const t = useTranslations('team')
  const tRole = useTranslations('team.roleOptions')
  const router = useRouter()
  const roleId = useId()
  const [role, setRole] = useState<TeamMemberRole>(currentRole)

  const change = useConfirmAction({
    successMessage: t('changeRole.done'),
    onSuccess: () => router.refresh(),
    run: async (): Promise<ConfirmOutcome> => {
      const result = await changeMemberRoleAction(operatorId, userId, role)
      return result.ok ? { ok: true } : { ok: false, error: result.detail ?? t(result.errorKey) }
    },
  })

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--sm"
        onClick={() => {
          setRole(currentRole)
          change.openDialog()
        }}
      >
        {t('changeRole.trigger')}
      </button>

      <ConfirmDialog
        {...change.dialogProps}
        title={t('changeRole.modalTitle', { email })}
        cancelLabel={t('cancel')}
        confirmLabel={t('changeRole.confirm')}
        pendingLabel={t('changeRole.confirming')}
        confirmDisabled={role === currentRole}
      >
        <Field id={roleId} label={t('changeRole.roleLabel')}>
          <select
            id={roleId}
            className="pt-select"
            value={role}
            onChange={(e) => setRole(e.target.value as TeamMemberRole)}
            disabled={change.dialogProps.pending}
          >
            {TEAM_MEMBER_ROLES.map((option) => (
              <option key={option} value={option}>
                {tRole(option)}
              </option>
            ))}
          </select>
        </Field>
      </ConfirmDialog>
    </>
  )
}
