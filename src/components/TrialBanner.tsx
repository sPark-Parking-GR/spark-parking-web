'use client'

import { useTranslations } from 'next-intl'
import { Notice } from '@/components/portal/Notice'
import { UpgradeLink } from './PlanGate'
import type { TrialState } from '@/lib/trial-state'

export function TrialBanner({
  state,
  canManagePlan,
}: {
  state: TrialState
  canManagePlan: boolean
}) {
  const t = useTranslations('trial')
  if (state.kind === 'none') return null

  if (state.kind === 'expired') {
    return (
      <Notice tone="bad" role="alert" title={t('expired.title')}>
        <span className="pt-cluster">
          <span>{canManagePlan ? t('expired.message') : t('expired.messageStaff')}</span>
          {canManagePlan ? <UpgradeLink label={t('choosePlan')} /> : null}
        </span>
      </Notice>
    )
  }

  return (
    <Notice tone={state.warn ? 'warn' : 'info'} role="status">
      <span className="pt-cluster">
        <span>{t('active.message', { count: state.daysLeft })}</span>
        {canManagePlan ? <UpgradeLink label={t('choosePlan')} /> : null}
      </span>
    </Notice>
  )
}
