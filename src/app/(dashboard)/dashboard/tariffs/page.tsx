import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { TariffPlanTable } from '@/components/TariffPlanTable'
import { sortTariffPlans } from '@/components/tariff-sort'
import { SearchInput } from '@/components/SearchInput'
import { Pagination } from '@/components/Pagination'
import { Notice } from '@/components/portal/Notice'
import { Toolbar } from '@/components/portal/Toolbar'
import { UpgradeLink } from '@/components/PlanGate'
import { listTariffPlans } from '@/lib/tariff-api'
import { loadQuotaGate } from '@/lib/plan-headroom'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'

const TARIFFS_PATH = '/dashboard/tariffs'
const PAGE_SIZE = 20

interface PageProps {
  searchParams: Promise<{
    q?: string
    skip?: string
    sort?: string
    dir?: string
    tariffLimit?: string
  }>
}

export default async function TariffsPage({ searchParams }: PageProps) {
  await requireSession()

  const t = await getTranslations('tariffs')
  const gate = await loadQuotaGate('tariffPlans')
  const canCreate = gate.state === 'open' || gate.state === 'unknown'
  const tPortal = await getTranslations('portal')
  const params = await searchParams
  const q = params.q?.trim() ?? ''
  const skip = Math.max(0, parseInt(params.skip ?? '0', 10) || 0)

  const { items: allItems } = await loadPage(() => listTariffPlans())

  const filtered = q
    ? allItems.filter((item) => item.name.toLowerCase().includes(q.toLowerCase()))
    : allItems
  const sorted = sortTariffPlans(filtered, params, false)
  const total = sorted.length
  const items = sorted.slice(skip, skip + PAGE_SIZE)

  const buildHref = (nextSkip: number) =>
    buildQuery(TARIFFS_PATH, {
      q: q || undefined,
      sort: params.sort,
      dir: params.dir,
      skip: nextSkip,
    })

  return (
    <div className="pt-page">
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        actions={
          canCreate ? (
            <Link href={`${TARIFFS_PATH}/new`} className="pt-btn pt-btn--pri">
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              {t('list.newPlan')}
            </Link>
          ) : (
            <button
              type="button"
              className="pt-btn pt-btn--pri"
              disabled
              aria-disabled="true"
              data-tooltip={
                gate.state === 'trial_expired'
                  ? t('list.trialExpired')
                  : t('list.tariffLimitReached')
              }
              data-tooltip-pos="bottom"
            >
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              {t('list.newPlan')}
            </button>
          )
        }
      />

      {gate.state === 'limit' || params.tariffLimit === '1' ? (
        <Notice tone="warn" role="alert">
          <span className="pt-cluster">
            <span>{t('list.tariffLimitReached')}</span>
            <UpgradeLink label={t('upgradeCta')} />
          </span>
        </Notice>
      ) : null}

      <Toolbar count={t('list.count', { count: total })}>
        <SearchInput placeholder={t('list.searchPlaceholder')} />
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          title={t('list.empty.title')}
          message={q ? t('list.empty.filtered') : t('list.empty.default')}
          action={
            q ? (
              <Link href={TARIFFS_PATH} className="pt-btn pt-btn--sm">
                {tPortal('clearFilters')}
              </Link>
            ) : canCreate ? (
              <Link href={`${TARIFFS_PATH}/new`} className="pt-btn pt-btn--pri pt-btn--sm">
                {t('list.newPlan')}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <TariffPlanTable items={items} />
          <Pagination skip={skip} take={PAGE_SIZE} total={total} buildHref={buildHref} sticky />
        </>
      )}
    </div>
  )
}
