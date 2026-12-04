'use client'

import { LogOut, MonitorSmartphone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Card, CardHead } from '@/components/portal/Card'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import { signOutEverywhereAction } from '@/lib/profile-actions'

/**
 * Sign out everywhere, this device included. The action ends in a redirect to sign-in on
 * success, so only a refusal ever comes back here.
 */
export function SessionsCard() {
  const t = useTranslations('profile.sessions')
  const tCommon = useTranslations('adminLifecycle')

  const signOut = useConfirmAction({
    successMessage: t('confirming'),
    run: async () => {
      const result = await signOutEverywhereAction()
      return { ok: false, error: t(result.errorKey) }
    },
  })

  return (
    <Card index={4} labelledBy="profile-sessions-title">
      <CardHead
        icon={<MonitorSmartphone size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('heading')}
        titleId="profile-sessions-title"
        sub={t('description')}
      />
      <div className="pt-cbody">
        <div className="pt-cluster">
          <button type="button" className="pt-btn pt-btn--danger-soft" onClick={signOut.openDialog}>
            <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('trigger')}
          </button>
        </div>
      </div>

      <ConfirmDialog
        {...signOut.dialogProps}
        title={t('modalTitle')}
        text={t('modalText')}
        tone="danger"
        cancelLabel={tCommon('cancel')}
        confirmLabel={t('confirm')}
        pendingLabel={t('confirming')}
      />
    </Card>
  )
}
