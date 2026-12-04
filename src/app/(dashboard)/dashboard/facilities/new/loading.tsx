import { getTranslations } from 'next-intl/server'
import { FacilityFormSkeleton } from '@/components/FacilityFormSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('facilities')

  return (
    <PageLoading
      title={t('actions.newFacility')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/facilities' },
        { label: t('actions.newFacility') },
      ]}
    >
      <FacilityFormSkeleton />
    </PageLoading>
  )
}
