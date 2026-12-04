import { getTranslations } from 'next-intl/server'
import { Tags } from 'lucide-react'
import type { UserRole } from '@spark/types'
import { BillingPlanCatalog } from './BillingPlanCatalog'
import { supportTags } from './support-tags'
import { Card, CardHead } from '@/components/portal/Card'
import { Notice } from '@/components/portal/Notice'
import { listOperatorPlanCatalog } from '@/lib/operator-subscription-api'
import type { OperatorPlanSummary } from '@/lib/operator-subscription-api'
import { loadPlanUsage } from '@/lib/plan-usage-api'

/** True when the API will refuse every create because the free trial is over. */
export async function isTrialExpired(): Promise<boolean> {
  return (await loadPlanUsage())?.source === 'trial_expired'
}

/**
 * Takes the place of a create or invite form once the trial is over. Everything already
 * created stays readable; only the entry points that would be refused show this.
 */
export async function TrialExpiredGate({ role }: { role: UserRole }) {
  const t = await getTranslations('trial')
  const canChoose = role === 'operator_admin'
  let plans: OperatorPlanSummary[] = []
  if (canChoose) {
    try {
      plans = await listOperatorPlanCatalog()
    } catch {
      plans = []
    }
  }

  return (
    <Card labelledBy="trial-expired-gate">
      <CardHead
        titleId="trial-expired-gate"
        icon={<Tags size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('gate.title')}
        sub={canChoose ? t('gate.sub') : t('expired.messageStaff')}
      />
      <div className="pt-cbody pt-stack">
        {canChoose && plans.length > 0 ? (
          <BillingPlanCatalog plans={plans} currentPlanCode={null} />
        ) : (
          <Notice tone="warn">
            {canChoose ? t.rich('gate.noPlans', supportTags()) : t('expired.messageStaff')}
          </Notice>
        )}
      </div>
    </Card>
  )
}
