import { getTranslations } from 'next-intl/server'
import { DriverPlanEditorSkeleton } from '@/components/DriverPlanEditorSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('driverPlans')

  return (
    <PageLoading
      title=""
      titleAccessory={<Skeleton width={220} height={28} radius={8} />}
      crumbs={[
        { label: t('list.title'), href: '/admin/driver-plans' },
        { label: <Skeleton width={110} height={14} /> },
      ]}
    >
      <DriverPlanEditorSkeleton />
    </PageLoading>
  )
}
