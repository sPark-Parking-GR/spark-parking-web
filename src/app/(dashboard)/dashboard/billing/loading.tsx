import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Card } from '@/components/portal/Card'
import { CardHeadSkeleton, Skeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('billing')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <div className="pt-split">
        <Card className="pt-card--pad">
          <div className="pt-sk-stack">
            <Skeleton width={72} height={72} radius="50%" />
            <Skeleton width={140} height={16} />
            <Skeleton width={90} height={22} radius={99} />
          </div>
        </Card>
        <div className="pt-col">
          <TableSkeleton rows={3} columns={2} />
          <Card>
            <CardHeadSkeleton flat />
            <div className="pt-cbody">
              <Skeleton width={180} height={26} radius={99} />
            </div>
          </Card>
        </div>
      </div>
      <CardHeadSkeleton flat />
      <div className="pt-cards">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="pt-card--pad">
            <div className="pt-sk-stack">
              <Skeleton width="55%" height={16} />
              <Skeleton width="40%" height={28} />
              <Skeleton width="100%" height={13} />
              <Skeleton width="100%" height={13} />
              <Skeleton width="100%" height={40} radius={12} />
            </div>
          </Card>
        ))}
      </div>
    </PageLoading>
  )
}
