import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const [t, tNav] = await Promise.all([getTranslations('ratings'), getTranslations('nav')])

  return (
    <PageLoading title={tNav('reviewModeration')} description={t('queue.description')}>
      <div className="pt-cluster" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} width={84} height={32} radius={999} />
        ))}
      </div>
      <Toolbar>
        <Skeleton width={200} height={40} radius={12} />
      </Toolbar>
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} width="100%" height={96} radius={16} />
      ))}
    </PageLoading>
  )
}
