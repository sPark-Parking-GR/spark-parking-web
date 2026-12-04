import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { TariffEditor } from '@/components/TariffEditor'
import { TrialExpiredGate } from '@/components/TrialExpiredGate'
import { requireSession } from '@/lib/dal'
import { loadQuotaGate } from '@/lib/plan-headroom'
import { buildDefaultDraft } from '@/lib/tariff-defaults'

export default async function NewTariffPlanPage() {
  const session = await requireSession()

  const t = await getTranslations('tariffs')

  const gate = await loadQuotaGate('tariffPlans')
  if (gate.state === 'limit') redirect('/dashboard/tariffs?tariffLimit=1')

  const header = (
    <PageHeader
      title={t('new.pageTitle')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/tariffs' },
        { label: t('new.pageTitle') },
      ]}
    />
  )

  if (gate.state === 'trial_expired') {
    return (
      <div className="pt-page">
        {header}
        <TrialExpiredGate role={session.user.role} />
      </div>
    )
  }

  return (
    <div className="pt-page">
      {header}
      <TariffEditor
        mode="create"
        plan={buildDefaultDraft({
          name: t('new.defaultName'),
          windowLabel: t('new.defaultWindowLabel'),
        })}
      />
    </div>
  )
}
