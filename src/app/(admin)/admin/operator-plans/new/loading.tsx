import { getTranslations } from 'next-intl/server'
import { OperatorPlanEditorSkeleton } from '@/components/OperatorPlanEditorSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('operatorPlans')

  return (
    <PageLoading
      title={t('new.pageTitle')}
      description={t('new.description')}
      crumbs={[
        { label: t('list.title'), href: '/admin/operator-plans' },
        { label: t('new.pageTitle') },
      ]}
    >
      <OperatorPlanEditorSkeleton />
    </PageLoading>
  )
}
