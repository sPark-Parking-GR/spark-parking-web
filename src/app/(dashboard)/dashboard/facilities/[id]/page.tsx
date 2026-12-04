import { notFound, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { FacilityForm } from '@/components/FacilityForm'
import { DeleteFacilityButton } from '@/components/DeleteFacilityButton'
import { PublishFacilityToggle } from '@/components/PublishFacilityToggle'
import { FacilityDetailTabs } from '@/components/FacilityDetailTabs'
import { FacilityOverviewPanel } from '@/components/FacilityOverviewPanel'
import { ManagersPanel } from '@/components/ManagersPanel'
import { RatingsPanel } from '@/components/ratings/RatingsPanel'
import {
  getFacilityForEdit,
  getFacilityTariffAssignments,
  ApiError,
  AuthRequiredError,
} from '@/lib/api'
import { listTariffPlans } from '@/lib/tariff-api'
import { getFacilityManagersAction } from '@/lib/facility-actions'
import { requireSession } from '@/lib/dal'
import { loadOnboarding } from '@/lib/onboarding-api'
import { parseReviewFilters } from '@/lib/ratings-schema'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string; rating?: string; comment?: string; cursor?: string }>
}

export default async function EditFacilityPage({ params, searchParams }: PageProps) {
  const session = await requireSession()

  const { id } = await params
  const query = await searchParams
  const { tab } = query

  const canManageAccess = session.user.role === 'operator_admin'
  // Kicked off before the facility/tariff awaits below so it resolves concurrently with
  // them rather than adding a serial round trip; the action swallows 403/404 to null so a
  // caller without access to the owning operator gets no panel instead of a broken one.
  const managersPromise = canManageAccess ? getFacilityManagersAction(id) : Promise.resolve(null)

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
  const onboarding = canManageAccess ? await loadOnboarding() : null
  const awaitingVerification = onboarding !== null && onboarding.operatorStatus === 'PENDING'
  const hasRatings = facility.kind === 'BUSINESS'
  const activeTab =
    tab === 'manage'
      ? 'manage'
      : tab === 'managers' && managers
        ? 'managers'
        : tab === 'ratings' && hasRatings
          ? 'ratings'
          : 'overview'

  const t = await getTranslations('facilities')

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={[
          { label: t('list.title'), href: '/dashboard/facilities' },
          { label: facility.name },
        ]}
        title={facility.name}
        titleAccessory={
          <>
            <PublishFacilityToggle
              id={id}
              initialIsActive={facility.isActive}
              initialIsPublished={facility.isPublished}
              lockedHint={awaitingVerification ? t('publishToggle.pendingVerification') : undefined}
            />
            <DeleteFacilityButton id={id} />
          </>
        }
      />
      <FacilityDetailTabs
        active={activeTab}
        showManagers={managers !== null}
        showRatings={hasRatings}
      />
      {activeTab === 'manage' ? (
        <FacilityForm mode="edit" facility={facility} tariff={tariff} />
      ) : activeTab === 'managers' && managers ? (
        <ManagersPanel
          kind="facility"
          resourceId={id}
          namespace="facilities"
          initial={managers}
          currentUserId={session.user.id}
        />
      ) : activeTab === 'ratings' ? (
        <RatingsPanel
          facilityId={id}
          basePath={`/dashboard/facilities/${id}`}
          baseParams={{ tab: 'ratings' }}
          filters={parseReviewFilters(query)}
          canReply={session.user.role === 'operator_admin'}
        />
      ) : (
        <FacilityOverviewPanel facility={facility} />
      )}
    </div>
  )
}
