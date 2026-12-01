'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ORG_PERMISSIONS, isStaffGrantableScope } from '@spark/types'
import type { OrgPermission } from '@spark/types'
import { setMemberScopesAction } from '@/lib/team-actions'
import { SCOPE_I18N_KEY } from '@/lib/team-types'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { Notice } from './portal/Notice'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

const STAFF_EDITABLE_PERMISSIONS = ORG_PERMISSIONS.filter(isStaffGrantableScope)

interface Props {
  operatorId: string
  userId: string
  email: string
  scopes: OrgPermission[]
}

export function TeamMemberScopesButton({ operatorId, userId, email, scopes }: Props) {
  const tCommon = useTranslations('team')
  const t = useTranslations('team.scopesEditor')
  const router = useRouter()
  const [selected, setSelected] = useState<Set<OrgPermission>>(() => new Set(scopes))
  const edit = useConfirmAction({
    successMessage: t('done'),
    onSuccess: () => router.refresh(),
    run: async (): Promise<ConfirmOutcome> => {
      const result = await setMemberScopesAction(operatorId, userId, Array.from(selected))
      if (result.ok) return { ok: true }
      const message = result.detail ?? tCommon(result.errorKey)
      return {
        ok: false,
        error:
          result.errorKey === 'errors.featureRequired' ? (
            <>
              {message}{' '}
              <Link href="/dashboard/billing" className="pt-btn pt-btn--sm">
                {tCommon('upgradeCta')}
              </Link>
            </>
          ) : (
            message
          ),
      }
    },
  })

  function toggle(scope: OrgPermission) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(scope)) next.delete(scope)
      else next.add(scope)
      return next
    })
  }

  function openModal() {
    setSelected(new Set(scopes))
    edit.openDialog()
  }

  return (
    <>
      <button type="button" className="pt-btn pt-btn--sm" onClick={openModal}>
        {t('trigger')}
      </button>

      <ConfirmDialog
        {...edit.dialogProps}
        title={t('modalTitle', { email })}
        wide
        cancelLabel={t('cancel')}
        confirmLabel={t('confirm')}
        pendingLabel={t('confirming')}
      >
        <Notice tone="warn" role="status">
          {t('signOutWarning', { email })}
        </Notice>
        <div className="pt-stack">
          {STAFF_EDITABLE_PERMISSIONS.map((scope) => {
            const key = SCOPE_I18N_KEY[scope]
            return (
              <label key={scope} className="pt-check">
                <input
                  type="checkbox"
                  checked={selected.has(scope)}
                  onChange={() => toggle(scope)}
                  disabled={edit.dialogProps.pending}
                />
                <span className="pt-stack">
                  <span>{t(`scopes.${key}.label`)}</span>
                  <span className="pt-dim pt-small">{t(`scopes.${key}.description`)}</span>
                </span>
              </label>
            )
          })}
        </div>
      </ConfirmDialog>
    </>
  )
}
