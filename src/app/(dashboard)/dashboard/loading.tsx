import { getTranslations } from 'next-intl/server'
import { ChartSkeleton, GaugeSkeleton } from '@/components/dashboard-overview/Skeletons'
import { PageLoading } from '@/components/portal/PageLoading'
import { ListSkeleton, Skeleton, StatCardSkeleton } from '@/components/Skeleton'

const KPI_COUNT = 5

function CardHeadBar({ width }: { width: number }) {
  return (
    <div className="pt-chead pt-chead--flat">
      <div className="pt-chead__grow">
        <Skeleton width={width} height={16} style={{ display: 'block' }} />
      </div>
    </div>
  )
}

export default async function Loading() {
  const t = await getTranslations('overview')

  return (
    <PageLoading
      title={t('title')}
      description={t('description')}
      actions={<Skeleton width={330} height={44} radius={12} />}
    >
      <section className="pt-kpis" data-count={KPI_COUNT}>
        {Array.from({ length: KPI_COUNT }, (_, i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </section>
      <div className="pt-row2">
        <section className="pt-card">
          <CardHeadBar width={120} />
          <div className="pt-cbody pt-cbody--chart">
            <ChartSkeleton />
          </div>
        </section>
        <section className="pt-card">
          <CardHeadBar width={120} />
          <div className="pt-cbody pt-cbody--center">
            <GaugeSkeleton />
          </div>
        </section>
      </div>
      <section className="pt-card">
        <CardHeadBar width={160} />
        <ListSkeleton />
      </section>
    </PageLoading>
  )
}
