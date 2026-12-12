import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { Skeleton } from '@/components/Skeleton'
import { FacilityCardGridSkeleton } from '@/components/FacilityCardGridSkeleton'

export default async function Loading() {
  const t = await getTranslations('facilities')

  return (
    <PageLoading title={t('list.title')}>
      <Toolbar>
        <Skeleton width={280} height={40} radius={12} />
        <Skeleton width={150} height={40} radius={12} />
        <Skeleton width={150} height={40} radius={12} />
        <Skeleton width={150} height={40} radius={12} />
        <Skeleton width={150} height={42} radius={12} />
      </Toolbar>
      <FacilityCardGridSkeleton />
    </PageLoading>
  )
}
