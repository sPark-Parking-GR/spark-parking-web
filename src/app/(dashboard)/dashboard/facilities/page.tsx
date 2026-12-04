import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { FacilityCardGrid } from '@/components/FacilityCardGrid'
import { FacilityFilters } from '@/components/FacilityFilters'
import { ViewToggle } from '@/components/ViewToggle'
import { FacilityMapView } from '@/components/FacilityMapView'
import { SearchInput } from '@/components/SearchInput'
import { Pagination } from '@/components/Pagination'
import { Notice } from '@/components/portal/Notice'
import { Toolbar } from '@/components/portal/Toolbar'
import { listFacilities } from '@/lib/api'
import { loadQuotaGate } from '@/lib/plan-headroom'
import { UpgradeLink } from '@/components/PlanGate'
import type { FacilityKind } from '@/lib/api'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'

const PAGE_SIZE = 20

const KINDS: FacilityKind[] = ['BUSINESS', 'FREE_PUBLIC', 'RESTRICTED', 'UNKNOWN']

interface PageProps {
  searchParams: Promise<{
    q?: string
    skip?: string
    status?: string
    published?: string
    kind?: string
    view?: string
    facilityLimit?: string
  }>
}

export default async function FacilitiesPage({ searchParams }: PageProps) {
  const t = await getTranslations('facilities')
  const tPortal = await getTranslations('portal')
  const session = await requireSession()

  const params = await searchParams
  const q = params.q?.trim() ?? ''
  const skip = Math.max(0, parseInt(params.skip ?? '0', 10) || 0)
  const isMap = params.view === 'map'

  const isActive =
    params.status === 'active' ? true : params.status === 'inactive' ? false : undefined
  const isPublished =
    params.published === 'published' ? true : params.published === 'unpublished' ? false : undefined
  const kind = KINDS.includes(params.kind as FacilityKind)
    ? (params.kind as FacilityKind)
    : undefined

  const filterParams = {
    q: q || undefined,
    status: params.status,
    published: params.published,
    kind,
    view: params.view,
  }

  const toolbar = (count?: string) => (
    <Toolbar count={count}>
      <SearchInput placeholder={t('list.searchPlaceholder')} />
      <FacilityFilters />
      <ViewToggle />
    </Toolbar>
  )

  const facilityGate = await loadQuotaGate('facilities')
  const canCreateFacility = facilityGate.state === 'open' || facilityGate.state === 'unknown'

  const header = (
    <PageHeader
      title={t('list.title')}
      actions={
        canCreateFacility ? (
          <Link href="/dashboard/facilities/new" className="pt-btn pt-btn--pri">
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('actions.newFacility')}
          </Link>
        ) : (
          <button
            type="button"
            className="pt-btn pt-btn--pri"
            disabled
            aria-disabled="true"
            data-tooltip={
              facilityGate.state === 'trial_expired'
                ? t('list.trialExpired')
                : t('list.facilityLimitReached')
            }
            data-tooltip-pos="bottom"
          >
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('actions.newFacility')}
          </button>
        )
      }
    />
  )

  const limitBanner =
    params.facilityLimit === '1' || facilityGate.state === 'limit' ? (
      <Notice tone="warn" role="alert">
        <span className="pt-cluster">
          <span>{t('list.facilityLimitReached')}</span>
          <UpgradeLink label={t('actions.upgradePlan')} />
        </span>
      </Notice>
    ) : null

  if (isMap) {
    return (
      <div className="pt-page">
        {header}
        {limitBanner}
        {toolbar()}
        <FacilityMapView
          filters={{ q: q || undefined, isActive, isPublished, kind }}
          role={session.user.role}
        />
      </div>
    )
  }

  const { items, total } = await loadPage(() =>
    listFacilities({
      skip,
      take: PAGE_SIZE,
      ...(q ? { q } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
      ...(isPublished !== undefined ? { isPublished } : {}),
      ...(kind ? { kind } : {}),
    }),
  )

  const buildHref = (nextSkip: number) =>
    buildQuery('/dashboard/facilities', { ...filterParams, skip: nextSkip })

  const hasFilters = Boolean(q || isActive !== undefined || isPublished !== undefined || kind)

  return (
    <div className="pt-page">
      {header}
      {limitBanner}
      {toolbar(t('list.count', { count: total }))}

      {items.length === 0 ? (
        <EmptyState
          title={t('list.emptyTitle')}
          message={hasFilters ? t('list.emptyFiltered') : t('list.emptyDefault')}
          action={
            hasFilters ? (
              <Link
                href={buildQuery('/dashboard/facilities', { view: params.view })}
                className="pt-btn"
              >
                {tPortal('clearFilters')}
              </Link>
            ) : canCreateFacility ? (
              <Link href="/dashboard/facilities/new" className="pt-btn pt-btn--pri pt-btn--sm">
                {t('actions.newFacility')}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <FacilityCardGrid items={items} role={session.user.role} />
          <Pagination skip={skip} take={PAGE_SIZE} total={total} buildHref={buildHref} sticky />
        </>
      )}
    </div>
  )
}
