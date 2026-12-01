import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('scan')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <div className="pt-halves">
        <section className="pt-card" aria-hidden="true">
          <CardHeadSkeleton />
          <div className="pt-cbody">
            <Skeleton width="100%" height={280} radius={14} style={{ display: 'block' }} />
          </div>
        </section>
        <div className="pt-col">
          <section className="pt-card" aria-hidden="true">
            <CardHeadSkeleton />
          </section>
          <section className="pt-card" aria-hidden="true">
            <CardHeadSkeleton />
            <div className="pt-cbody pt-form">
              <Skeleton width="100%" height={44} radius={12} style={{ display: 'block' }} />
              <Skeleton width="100%" height={40} radius={12} style={{ display: 'block' }} />
            </div>
          </section>
        </div>
      </div>
    </PageLoading>
  )
}
