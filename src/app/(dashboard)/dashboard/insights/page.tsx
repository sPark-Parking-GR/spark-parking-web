import { redirect } from 'next/navigation'
import { Building2 } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { INSIGHTS_LOCKED_MAX_DAYS } from '@spark/types'
import type { InsightsOverview, InsightsRangeDays } from '@spark/types'
import { InsightsView } from '@/components/insights/InsightsView'
import { LiveRefresher } from '@/components/insights/LiveRefresher'
import { RangeSelector } from '@/components/insights/RangeSelector'
import { PageHeader } from '@/components/PageHeader'
import { FacilitySelect } from '@/components/portal/FacilitySelect'
import { StateBlock } from '@/components/portal/StateBlock'
import { listFacilities } from '@/lib/api'
import { settle } from '@/lib/dashboard-overview-data'
import { requireSession } from '@/lib/dal'
import { getInsightsOverview, listOperatorAlerts } from '@/lib/insights-api'
import { parseInsightsDays } from '@/lib/insights-schema'
import { isFeatureRequiredError } from '@/lib/plan-limit'

interface PageProps {
  searchParams: Promise<{ facilityId?: string; days?: string }>
}

// Insights exist only for bookable car parks: the other kinds are catalogue entries nobody books.
const FACILITY_LIMIT = 100

async function loadOverview(
  facilityId: string,
  days: InsightsRangeDays,
): Promise<InsightsOverview> {
  try {
    return await getInsightsOverview({ facilityId, days })
  } catch (err) {
    // A plan without insights.advanced is refused any range past a week; it still gets the week.
    if (!isFeatureRequiredError(err) || days <= INSIGHTS_LOCKED_MAX_DAYS) throw err
    return getInsightsOverview({ facilityId, days: INSIGHTS_LOCKED_MAX_DAYS })
  }
}

export default async function InsightsPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin' && session.user.role !== 'operator_staff') {
    redirect('/dashboard')
  }

  const params = await searchParams
  const [t, locale] = await Promise.all([getTranslations('businessInsights'), getLocale()])
  const { items } = await listFacilities({ take: FACILITY_LIMIT, kind: 'BUSINESS' })
  const facilities = items.filter((f) => f.kind === 'BUSINESS')
  const selected = facilities.find((f) => f.id === params.facilityId) ?? facilities[0]

  if (!selected) {
    return (
      <div className="pt-page">
        <PageHeader title={t('title')} description={t('description')} />
        <StateBlock
          variant="card"
          icon={<Building2 size={22} strokeWidth={1.8} />}
          title={t('noFacility.title')}
          message={t('noFacility.message')}
        />
      </div>
    )
  }

  const days = parseInsightsDays(params.days)
  const alerts = settle(() => listOperatorAlerts({ limit: 20 }))
  const overview = await loadOverview(selected.id, days)
  const shownDays = overview.series?.length === days ? days : INSIGHTS_LOCKED_MAX_DAYS

  return (
    <div className="pt-page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <>
            <RangeSelector
              active={overview.locked ? INSIGHTS_LOCKED_MAX_DAYS : shownDays}
              locked={overview.locked}
            />
            <LiveRefresher generatedAt={overview.generatedAt} />
          </>
        }
      />
      {facilities.length > 1 ? (
        <FacilitySelect facilities={facilities} selectedId={selected.id} label={t('facility')} />
      ) : null}
      <InsightsView key={selected.id} overview={overview} alerts={alerts} locale={locale} />
    </div>
  )
}
