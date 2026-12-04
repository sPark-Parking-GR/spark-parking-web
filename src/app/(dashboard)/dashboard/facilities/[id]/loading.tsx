import { getTranslations } from 'next-intl/server'
import { FacilityDetailLoadingSwitch } from '@/components/FacilityDetailLoadingSwitch'
import { FacilityFormSkeleton } from '@/components/FacilityFormSkeleton'
import { FacilityOverviewSkeleton } from '@/components/FacilityOverviewSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('facilities')

  return (
    <PageLoading
      title=""
      crumbs={[
        { label: t('list.title'), href: '/dashboard/facilities' },
        { label: <Skeleton width={110} height={14} /> },
      ]}
      titleAccessory={<Skeleton width={220} height={28} radius={8} />}
    >
      <div className="pt-tabs pt-tabs--line" aria-hidden="true">
        <span className="pt-tab">
          <Skeleton width={72} height={14} />
        </span>
        <span className="pt-tab">
          <Skeleton width={60} height={14} />
        </span>
      </div>
      <FacilityDetailLoadingSwitch
        overview={<FacilityOverviewSkeleton />}
        manage={<FacilityFormSkeleton />}
      />
    </PageLoading>
  )
}
