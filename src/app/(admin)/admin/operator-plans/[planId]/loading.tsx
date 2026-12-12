import { getTranslations } from 'next-intl/server'
import { OperatorPlanEditorSkeleton } from '@/components/OperatorPlanEditorSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('operatorPlans')

  return (
    <PageLoading
      title=""
      titleAccessory={<Skeleton width={220} height={28} radius={8} />}
      crumbs={[
        { label: t('list.title'), href: '/admin/operator-plans' },
        { label: <Skeleton width={110} height={14} /> },
      ]}
    >
      <OperatorPlanEditorSkeleton />
    </PageLoading>
  )
}
