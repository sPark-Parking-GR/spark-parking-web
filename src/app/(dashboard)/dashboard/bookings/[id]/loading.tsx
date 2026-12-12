import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('bookings')

  return (
    <PageLoading
      title={t('title')}
      crumbs={[
        { label: t('detail.crumb'), href: '/dashboard/bookings' },
        { label: t('detail.current') },
      ]}
    >
      <div className="pt-split">
        <section className="pt-card" aria-hidden="true">
          <CardHeadSkeleton sub={false} />
          <div className="pt-cbody pt-sk-stack">
            <Skeleton width="80%" height={14} />
            <Skeleton width="60%" height={14} />
            <Skeleton width="70%" height={14} />
          </div>
        </section>
        <div className="pt-col">
          {Array.from({ length: 2 }).map((_, i) => (
            <section key={i} className="pt-card" aria-hidden="true">
              <CardHeadSkeleton />
              <div className="pt-cbody pt-sk-stack">
                <Skeleton width="90%" height={14} />
                <Skeleton width="50%" height={14} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </PageLoading>
  )
}
