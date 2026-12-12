import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Tags } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { BillingPlanPanel } from '@/components/BillingPlanPanel'
import { BillingPlanCatalog } from '@/components/BillingPlanCatalog'
import { CardHead } from '@/components/portal/Card'
import { Notice } from '@/components/portal/Notice'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireBillingAccess, requireSession } from '@/lib/dal'
import { getMyOperatorSubscription, listOperatorPlanCatalog } from '@/lib/operator-subscription-api'
import type { MyOperatorSubscription, OperatorPlanSummary } from '@/lib/operator-subscription-api'

interface PageProps {
  searchParams: Promise<{ checkout?: string }>
}

export default async function BillingPage({ searchParams }: PageProps) {
  const session = await requireSession()
  await requireBillingAccess(session)
  if (session.user.role !== 'operator_admin') {
    redirect('/dashboard')
  }

  const t = await getTranslations('billing')
  const params = await searchParams
  const checkout =
    params.checkout === 'success' || params.checkout === 'cancel' ? params.checkout : null

  let subscription: MyOperatorSubscription
  try {
    subscription = await getMyOperatorSubscription()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    throw err
  }

  let plans: OperatorPlanSummary[] = []
  try {
    plans = await listOperatorPlanCatalog()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    // A catalog failure is non-fatal — the current-plan panel is this page's primary
    // content, so it costs the upgrade section rather than the whole page.
  }

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />

      {checkout === 'success' ? (
        <Notice tone="good" role="status">
          {t('checkoutReturn.success')}
        </Notice>
      ) : null}

      {checkout === 'cancel' ? (
        <Notice tone="info" role="status">
          {t('checkoutReturn.cancelled')}
        </Notice>
      ) : null}

      <BillingPlanPanel subscription={subscription} />

      <section className="pt-stack" aria-labelledby="billing-plans">
        <CardHead
          flat
          titleId="billing-plans"
          icon={<Tags size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('plans.heading')}
          sub={t('plans.subtitle')}
        />
        {plans.length === 0 ? (
          <EmptyState title={t('plans.empty.title')} message={t('plans.empty.message')} />
        ) : (
          <BillingPlanCatalog plans={plans} currentPlanCode={subscription.planCode} />
        )}
      </section>
    </div>
  )
}
