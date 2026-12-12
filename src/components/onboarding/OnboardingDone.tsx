import { getTranslations } from 'next-intl/server'
import { CircleCheck } from 'lucide-react'
import type { OperatorOnboardingView } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import { businessStatus } from '@/lib/business-status'
import { completeOnboardingAction } from '@/lib/onboarding-actions'

interface Props {
  onboarding: OperatorOnboardingView
  facility: { name: string; address: string; isActive: boolean; isPublished: boolean } | null
  trialDaysLeft: number | null
  failed: boolean
}

const STATUS_TONE = {
  suspended: 'bad',
  pending_verification: 'warn',
  unpublished: 'neutral',
  live: 'good',
} as const

export async function OnboardingDone({ onboarding, facility, trialDaysLeft, failed }: Props) {
  const t = await getTranslations('setup.done')
  const tStatus = await getTranslations('businessCard.status')
  const status = businessStatus(onboarding.operatorStatus, facility)
  const { profile, steps } = onboarding
  const yes = t('complete')
  const no = t('missing')

  return (
    <Card labelledBy="setup-done-title">
      <CardHead
        titleId="setup-done-title"
        icon={<CircleCheck size={20} strokeWidth={1.8} />}
        tone="green"
        title={t('title')}
        sub={t('sub')}
        actions={<StatusPill tone={STATUS_TONE[status]}>{tStatus(status)}</StatusPill>}
      />
      <div className="pt-cbody pt-stack">
        {failed ? (
          <Notice tone="bad" role="alert">
            {t('failed')}
          </Notice>
        ) : null}
        {status === 'pending_verification' ? <Notice tone="info">{t('pendingNote')}</Notice> : null}
        <KeyValueGrid
          columns={2}
          items={[
            { label: t('business'), value: profile.legalName ?? profile.name },
            { label: t('taxId'), value: profile.taxId ?? no },
            { label: t('facility'), value: facility ? facility.name : no },
            { label: t('tariff'), value: steps.tariff ? yes : no },
            {
              label: t('trial'),
              value: trialDaysLeft === null ? '—' : t('trialDays', { count: trialDaysLeft }),
            },
          ]}
        />
        <form action={completeOnboardingAction}>
          <button type="submit" className="pt-btn pt-btn--pri pt-btn--lg">
            {t('cta')}
          </button>
        </form>
      </div>
    </Card>
  )
}
