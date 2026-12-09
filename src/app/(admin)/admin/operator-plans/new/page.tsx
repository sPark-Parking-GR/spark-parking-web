import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ALL_ANALYTICS_SECTIONS, hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { OperatorPlanEditor } from '@/components/OperatorPlanEditor'
import { requireSession } from '@/lib/dal'
import type { OperatorPlanDraft } from '@/lib/operator-plan-api'

function buildDefaultDraft(): OperatorPlanDraft {
  return {
    code: '',
    name: '',
    description: '',
    priceCents: 0,
    currency: 'EUR',
    interval: 'MONTHLY',
    entitlements: {
      maxFacilities: 1,
      maxTariffPlans: 1,
      maxStaffSeats: 1,
      features: [],
      commissionBps: 0,
      analytics: {
        owner: [...ALL_ANALYTICS_SECTIONS.owner],
        staff: [...ALL_ANALYTICS_SECTIONS.staff],
      },
    },
    isPublic: true,
    sortOrder: 0,
    trialDays: null,
  }
}

export default async function AdminNewOperatorPlanPage() {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'platform:billing.manage')) {
    redirect('/dashboard')
  }

  const t = await getTranslations('operatorPlans')

  return (
    <div className="pt-page">
      <PageHeader
        title={t('new.pageTitle')}
        description={t('new.description')}
        crumbs={[
          { label: t('list.title'), href: '/admin/operator-plans' },
          { label: t('new.pageTitle') },
        ]}
      />
      <OperatorPlanEditor mode="create" plan={buildDefaultDraft()} />
    </div>
  )
}
