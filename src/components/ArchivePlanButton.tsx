'use client'

import { useTranslations } from 'next-intl'
import { archiveOperatorPlanAction } from '@/lib/operator-plan-actions'
import { ArchivePlanDialogButton } from './subscription-plans/ArchivePlanDialogButton'

interface Props {
  planId: string
  planName: string
  subscribers: number
  iconOnly?: boolean
}

export function ArchivePlanButton({ planId, planName, subscribers, iconOnly = false }: Props) {
  const t = useTranslations('operatorPlans')
  const body = t('archive.body')

  return (
    <ArchivePlanDialogButton
      planName={planName}
      iconOnly={iconOnly}
      labels={{
        trigger: t('archive.buttonLabel'),
        tooltip: t('archive.tooltip'),
        title: t('archive.title', { name: planName }),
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
        const result = await archiveOperatorPlanAction(planId, reason)
        return result.ok ? null : (result.detail ?? t(result.errorKey))
      }}
    />
  )
}
