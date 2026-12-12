import { getTranslations } from 'next-intl/server'
import { DriverPlanEditorSkeleton } from '@/components/DriverPlanEditorSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('driverPlans')

  return (
    <PageLoading
      title={t('new.pageTitle')}
      description={t('new.description')}
      crumbs={[
        { label: t('list.title'), href: '/admin/driver-plans' },
        { label: t('new.pageTitle') },
      ]}
    >
      <DriverPlanEditorSkeleton />
    </PageLoading>
  )
}
