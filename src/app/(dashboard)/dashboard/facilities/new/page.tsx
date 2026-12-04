import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { FacilityForm } from '@/components/FacilityForm'
import { TrialExpiredGate } from '@/components/TrialExpiredGate'
import { loadQuotaGate } from '@/lib/plan-headroom'
import { requireSession } from '@/lib/dal'

export default async function NewFacilityPage() {
  const t = await getTranslations('facilities')
  const session = await requireSession()

  const gate = await loadQuotaGate('facilities')
  if (gate.state === 'limit') {
    redirect('/dashboard/facilities?facilityLimit=1')
  }

  return (
    <div className="pt-page">
      <PageHeader
        title={t('actions.newFacility')}
        crumbs={[
          { label: t('list.title'), href: '/dashboard/facilities' },
          { label: t('actions.newFacility') },
        ]}
      />
      {gate.state === 'trial_expired' ? (
        <TrialExpiredGate role={session.user.role} />
      ) : (
        <FacilityForm mode="create" />
      )}
    </div>
  )
}
