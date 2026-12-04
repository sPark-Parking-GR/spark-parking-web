import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { TariffPlanTable } from '@/components/TariffPlanTable'
import { sortTariffPlans } from '@/components/tariff-sort'
import { SearchInput } from '@/components/SearchInput'
import { Pagination } from '@/components/Pagination'
import { Toolbar } from '@/components/portal/Toolbar'
import { listTariffPlans } from '@/lib/tariff-api'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'

const TARIFFS_PATH = '/dashboard/tariffs'
const PAGE_SIZE = 20

interface PageProps {
  searchParams: Promise<{ q?: string; skip?: string; sort?: string; dir?: string }>
}

export default async function TariffsPage({ searchParams }: PageProps) {
  await requireSession()

  const t = await getTranslations('tariffs')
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
          <Link href={`${TARIFFS_PATH}/new`} className="pt-btn pt-btn--pri">
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('list.newPlan')}
          </Link>
        }
      />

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
            ) : (
              <Link href={`${TARIFFS_PATH}/new`} className="pt-btn pt-btn--pri pt-btn--sm">
                {t('list.newPlan')}
              </Link>
            )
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
