import { notFound, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { FacilityForm } from '@/components/FacilityForm'
import { DeleteFacilityButton } from '@/components/DeleteFacilityButton'
import { PublishFacilityToggle } from '@/components/PublishFacilityToggle'
import { FacilityDetailTabs } from '@/components/FacilityDetailTabs'
import { FacilityOverviewPanel } from '@/components/FacilityOverviewPanel'
import { ManagersPanel } from '@/components/ManagersPanel'
import { AdminReviewsPanel } from '@/components/ratings/AdminReviewsPanel'
import {
  getFacilityForEdit,
  getFacilityTariffAssignments,
  ApiError,
  AuthRequiredError,
} from '@/lib/api'
import { listTariffPlans } from '@/lib/tariff-api'
import { getFacilityManagersAction } from '@/lib/facility-actions'
import { requireSession } from '@/lib/dal'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string; cursor?: string }>
}

export default async function AdminEditFacilityPage({ params, searchParams }: PageProps) {
  const session = await requireSession()

  const { id } = await params
  const { tab, cursor } = await searchParams

  // Kicked off before the facility/tariff awaits below so it resolves concurrently with
  // them rather than adding a serial round trip; the action swallows 403/404 to null so an
  // admin who is only STAFF on the owning operator gets no panel instead of a broken one.
  const managersPromise = getFacilityManagersAction(id)

  let facility
  let tariff
  try {
    facility = await getFacilityForEdit(id)
    // Tariffs only apply to bookable facilities; catalog-only kinds skip both requests.
    if (facility.kind === 'BUSINESS') {
      const [plansResult, assignmentsResult] = await Promise.all([
        listTariffPlans(),
        getFacilityTariffAssignments(id),
      ])
      tariff = {
        facilityId: id,
        assignments: assignmentsResult.assignments,
        defaultPlan: assignmentsResult.defaultPlan,
        tariffPlans: plansResult.items,
      }
    }
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) notFound()
    throw err
  }

  const managers = await managersPromise
  const hasReviews = facility.kind === 'BUSINESS'
  const activeTab =
    tab === 'manage'
      ? 'manage'
      : tab === 'managers' && managers
        ? 'managers'
        : tab === 'reviews' && hasReviews
          ? 'reviews'
          : 'overview'

  const t = await getTranslations('facilities')

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={[{ label: t('list.title'), href: '/admin/facilities' }, { label: facility.name }]}
        title={facility.name}
        titleAccessory={
          <>
            <PublishFacilityToggle
              id={id}
              initialIsActive={facility.isActive}
              initialIsPublished={facility.isPublished}
            />
            <DeleteFacilityButton id={id} />
          </>
        }
      />
      <FacilityDetailTabs
        active={activeTab}
        showManagers={managers !== null}
        showReviews={hasReviews}
      />
      {activeTab === 'manage' ? (
        <FacilityForm mode="edit" facility={facility} isPlatformAdmin tariff={tariff} />
      ) : activeTab === 'managers' && managers ? (
        <ManagersPanel
          kind="facility"
          resourceId={id}
          namespace="facilities"
          initial={managers}
          currentUserId={session.user.id}
          isPlatformAdmin
        />
      ) : activeTab === 'reviews' ? (
        <AdminReviewsPanel facilityId={id} basePath={`/admin/facilities/${id}`} cursor={cursor} />
      ) : (
        <FacilityOverviewPanel facility={facility} />
      )}
    </div>
  )
}
