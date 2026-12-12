import { redirect } from 'next/navigation'
import { Building2 } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { FacilitySelect } from '@/components/portal/FacilitySelect'
import { StateBlock } from '@/components/portal/StateBlock'
import { RatingsPanel } from '@/components/ratings/RatingsPanel'
import { listFacilities } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { canSee, loadOperatorAccess } from '@/lib/operator-analytics-access'
import { parseReviewFilters } from '@/lib/ratings-schema'

interface PageProps {
  searchParams: Promise<{
    facilityId?: string
    rating?: string
    comment?: string
    cursor?: string
    operatorId?: string
  }>
}

// Ratings exist only for bookable car parks; the other kinds are catalogue entries riders cannot review.
const FACILITY_LIMIT = 100

export default async function RatingsPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin' && session.user.role !== 'operator_staff') {
    redirect('/dashboard')
  }

  const params = await searchParams
  if (!canSee(await loadOperatorAccess(params.operatorId), 'ratings')) redirect('/dashboard')
  const t = await getTranslations('ratings')
  const { items } = await listFacilities({ take: FACILITY_LIMIT, kind: 'BUSINESS' })
  const facilities = items.filter((f) => f.kind === 'BUSINESS')
  const selected = facilities.find((f) => f.id === params.facilityId) ?? facilities[0]

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      {selected ? (
        <>
          {facilities.length > 1 ? (
            <FacilitySelect
              facilities={facilities}
              selectedId={selected.id}
              label={t('facility')}
              resetParams={['cursor', 'rating', 'comment']}
            />
          ) : null}
          <RatingsPanel
            key={selected.id}
            facilityId={selected.id}
            basePath="/dashboard/ratings"
            baseParams={facilities.length > 1 ? { facilityId: selected.id } : {}}
            filters={parseReviewFilters(params)}
            canReply={session.user.role === 'operator_admin'}
          />
        </>
      ) : (
        <StateBlock
          variant="card"
          icon={<Building2 size={22} strokeWidth={1.8} />}
          title={t('noFacility.title')}
          message={t('noFacility.message')}
        />
      )}
    </div>
  )
}
