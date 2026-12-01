'use client'

import { useTranslations } from 'next-intl'
import { archiveDriverPlanAction } from '@/lib/driver-plan-actions'
import { ArchivePlanDialogButton } from '../subscription-plans/ArchivePlanDialogButton'

interface Props {
  planId: string
  planName: string
  subscribers: number
  iconOnly?: boolean
}

export function ArchivePlanButton({ planId, planName, subscribers, iconOnly = false }: Props) {
  const t = useTranslations('driverPlans')
  const body = t('archive.body', { name: planName })

  return (
    <ArchivePlanDialogButton
      planName={planName}
      iconOnly={iconOnly}
      labels={{
        trigger: iconOnly ? t('archive.buttonLabel') : t('archive.trigger'),
        tooltip: t('archive.tooltip'),
        title: t('archive.title'),
        text:
          subscribers > 0 ? `${body} ${t('archive.subscribers', { count: subscribers })}` : body,
        reasonLabel: t('archive.reasonLabel'),
        reasonPlaceholder: t('archive.reasonPlaceholder'),
        reasonTooShort: t('archive.reasonTooShort'),
        cancel: t('archive.cancel'),
        confirm: t('archive.confirm'),
        archiving: t('archive.archiving'),
        done: t('archive.done'),
      }}
      onArchive={async (reason) => {
        const result = await archiveDriverPlanAction(planId, reason)
        return result.ok ? null : (result.detail ?? t(result.errorKey))
      }}
    />
  )
}
