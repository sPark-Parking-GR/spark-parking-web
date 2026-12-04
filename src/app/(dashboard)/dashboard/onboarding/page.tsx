import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Banknote, Building2, ParkingSquare } from 'lucide-react'
import type { OperatorOnboardingView } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { FacilityForm } from '@/components/FacilityForm'
import { TariffEditor } from '@/components/TariffEditor'
import { TrialExpiredGate } from '@/components/TrialExpiredGate'
import { BusinessDetailsForm } from '@/components/onboarding/BusinessDetailsForm'
import { OnboardingDone } from '@/components/onboarding/OnboardingDone'
import { WizardStepper } from '@/components/onboarding/WizardStepper'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { ApiError, AuthRequiredError, getFacilityForEdit } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getOnboarding } from '@/lib/onboarding-api'
import { ONBOARDING_PATH, resolveWizardStep } from '@/lib/onboarding-gate'
import { lockedIdentityFields } from '@/lib/business-profile-schema'
import { loadPlanUsage } from '@/lib/plan-usage-api'
import { evaluateQuota } from '@/lib/plan-headroom'
import { buildDefaultDraft } from '@/lib/tariff-defaults'
import { listTariffPlans } from '@/lib/tariff-api'

const FIRST_TARIFF_PRICE_CENTS = 100

interface PageProps {
  searchParams: Promise<{ step?: string; error?: string }>
}

async function loadOnboardingOrRedirect(): Promise<OperatorOnboardingView> {
  try {
    return await getOnboarding()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    throw err
  }
}

export default async function OnboardingPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin') redirect('/dashboard')

  const params = await searchParams
  const onboarding = await loadOnboardingOrRedirect()
  if (onboarding.completedAt && !params.step) redirect('/dashboard')

  const t = await getTranslations('setup')
  const tTariffs = await getTranslations('tariffs')
  const step = resolveWizardStep(params.step, onboarding.steps)
  const usage = await loadPlanUsage()

  const skip = (
    <div className="pt-cluster">
      <Link href={`${ONBOARDING_PATH}?step=done`} className="pt-btn pt-btn--ghost pt-btn--sm">
        {t('skip')}
      </Link>
    </div>
  )

  let body
  if (step === 'business') {
    const { profile, operatorStatus } = onboarding
    body = (
      <BusinessDetailsForm
        initial={{
          legalName: profile.legalName ?? '',
          taxId: profile.taxId ?? '',
          phone: profile.phone ?? '',
          website: profile.website ?? '',
          billingAddress: profile.billingAddress ?? '',
        }}
        locked={lockedIdentityFields(operatorStatus, profile)}
      />
    )
  } else if (step === 'facility') {
    if (onboarding.steps.facility && onboarding.facilityId) {
      const facility = await getFacilityForEdit(onboarding.facilityId)
      body = (
        <Card labelledBy="setup-facility-done">
          <CardHead
            titleId="setup-facility-done"
            icon={<ParkingSquare size={20} strokeWidth={1.8} />}
            tone="green"
            title={t('facility.doneTitle')}
            sub={t('facility.doneSub')}
          />
          <div className="pt-cbody pt-stack">
            <KeyValueGrid
              columns={2}
              items={[
                { label: t('facility.name'), value: facility.name },
                { label: t('facility.address'), value: facility.address },
              ]}
            />
            <div className="pt-cluster">
              <Link href={`/dashboard/facilities/${facility.id}?tab=manage`} className="pt-btn">
                {t('facility.edit')}
              </Link>
              <Link href={`${ONBOARDING_PATH}?step=tariff`} className="pt-btn pt-btn--pri">
                {t('continue')}
              </Link>
            </div>
          </div>
        </Card>
      )
    } else if (evaluateQuota(usage, 'facilities').state === 'trial_expired') {
      body = <TrialExpiredGate role={session.user.role} />
    } else {
      body = (
        <>
          <FacilityForm mode="create" returnTo={ONBOARDING_PATH} />
          {skip}
        </>
      )
    }
  } else if (step === 'tariff') {
    if (onboarding.steps.tariff) {
      const { items } = await listTariffPlans()
      const plan = items.find((item) => item.isActive) ?? items[0]
      body = (
        <Card labelledBy="setup-tariff-done">
          <CardHead
            titleId="setup-tariff-done"
            icon={<Banknote size={20} strokeWidth={1.8} />}
            tone="green"
            title={t('tariff.doneTitle')}
            sub={t('tariff.doneSub')}
          />
          <div className="pt-cbody pt-stack">
            {plan ? <KeyValueGrid items={[{ label: t('tariff.name'), value: plan.name }]} /> : null}
            <div className="pt-cluster">
              <Link href="/dashboard/tariffs" className="pt-btn">
                {t('tariff.manage')}
              </Link>
              <Link href={`${ONBOARDING_PATH}?step=done`} className="pt-btn pt-btn--pri">
                {t('continue')}
              </Link>
            </div>
          </div>
        </Card>
      )
    } else if (evaluateQuota(usage, 'tariffPlans').state === 'trial_expired') {
      body = <TrialExpiredGate role={session.user.role} />
    } else {
      body = (
        <>
          <TariffEditor
            mode="create"
            returnTo={ONBOARDING_PATH}
            plan={buildDefaultDraft({
              name: tTariffs('new.defaultName'),
              windowLabel: tTariffs('new.defaultWindowLabel'),
              priceCents: FIRST_TARIFF_PRICE_CENTS,
              asDefault: true,
            })}
          />
          {skip}
        </>
      )
    }
  } else {
    const facility =
      onboarding.facilityId !== null ? await getFacilityForEdit(onboarding.facilityId) : null
    body = (
      <OnboardingDone
        onboarding={onboarding}
        facility={facility}
        trialDaysLeft={usage?.trial && !usage.trial.expired ? usage.trial.daysLeft : null}
        failed={params.error === '1'}
      />
    )
  }

  return (
    <div className="pt-page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        titleAccessory={<Building2 size={22} strokeWidth={1.8} aria-hidden="true" />}
      />
      <WizardStepper current={step} />
      {body}
    </div>
  )
}
