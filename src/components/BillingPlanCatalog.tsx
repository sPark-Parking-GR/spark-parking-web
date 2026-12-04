'use client'

import { useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Gem } from 'lucide-react'
import { UpgradeRequestModal } from './UpgradeRequestModal'
import { Spinner } from './Spinner'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import { FEATURE_LABEL_KEY, QUOTA_KEYS, bpsToPercentInput } from '@/lib/operator-plan-schema'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { startOperatorCheckoutAction } from '@/lib/operator-subscription-actions'
import type { OperatorPlanSummary } from '@/lib/operator-subscription-api'
import type { BillingInterval } from '@spark/types'

interface Props {
  plans: OperatorPlanSummary[]
  currentPlanCode: string | null
}

const INTERVAL_LABEL_KEY: Record<BillingInterval, string> = {
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
}

export function BillingPlanCatalog({ plans, currentPlanCode }: Props) {
  const t = useTranslations('billing')
  const format = useDashboardFormatters()
  const [target, setTarget] = useState<OperatorPlanSummary | null>(null)
  const [checkoutPlanId, setCheckoutPlanId] = useState<string | null>(null)
  const [error, setError] = useState<{ planId: string; message: string } | null>(null)
  const [, startTransition] = useTransition()

  const startCheckout = (plan: OperatorPlanSummary) => {
    setError(null)
    setCheckoutPlanId(plan.id)
    startTransition(async () => {
      const result = await startOperatorCheckoutAction(plan.id)
      if (!result.ok) {
        setError({ planId: plan.id, message: result.detail ?? t(result.errorKey) })
        setCheckoutPlanId(null)
        return
      }
      // Stripe Checkout is a different origin, so the router cannot take us there — and the
      // pending state is deliberately left on while the document navigation happens.
      window.location.href = result.checkoutUrl
    })
  }

  return (
    <>
      <div className="pt-cards">
        {plans.map((plan, index) => {
          const isCurrent = currentPlanCode !== null && plan.code === currentPlanCode
          const titleId = `plan-${plan.id}`
          return (
            <Card
              key={plan.id}
              as="article"
              index={index}
              labelledBy={titleId}
              className={`pt-card--fill${isCurrent ? ' pt-card--active' : ''}`}
            >
              <CardHead
                level={3}
                titleId={titleId}
                icon={<Gem size={20} strokeWidth={1.8} />}
                tone="violet"
                title={plan.name}
                sub={plan.description ?? undefined}
                actions={
                  isCurrent ? (
                    <StatusPill tone="pri" size="sm">
                      {t('plans.currentBadge')}
                    </StatusPill>
                  ) : undefined
                }
              />
              <div className="pt-cbody">
                <p className="pt-figure">
                  {format.money(plan.priceCents, plan.currency)}
                  <small>{t(`plans.interval.${INTERVAL_LABEL_KEY[plan.interval]}`)}</small>
                </p>

                <KeyValueGrid
                  columns={2}
                  items={[
                    ...QUOTA_KEYS.map((quota) => {
                      const limit = plan.entitlements[quota]
                      return {
                        label: t(`usage.${quota}`),
                        value: limit === null ? t('usage.unlimitedShort') : String(limit),
                      }
                    }),
                    {
                      label: t('current.commission'),
                      value: t('current.commissionValue', {
                        percent: bpsToPercentInput(plan.entitlements.commissionBps),
                      }),
                    },
                  ]}
                />

                {plan.entitlements.features.length > 0 ? (
                  <div className="pt-cluster">
                    {plan.entitlements.features.map((feature) => (
                      <StatusPill
                        key={feature}
                        tone="neutral"
                        size="sm"
                        icon={<Check size={13} strokeWidth={2.4} />}
                      >
                        {t(`features.names.${FEATURE_LABEL_KEY[feature]}`)}
                      </StatusPill>
                    ))}
                  </div>
                ) : null}

                {isCurrent ? null : (
                  <div className="pt-stack">
                    {error?.planId === plan.id ? (
                      <Notice tone="bad" role="alert">
                        {error.message}
                      </Notice>
                    ) : null}

                    <button
                      type="button"
                      className="pt-btn pt-btn--pri pt-btn--block"
                      disabled={checkoutPlanId !== null}
                      aria-busy={checkoutPlanId === plan.id ? true : undefined}
                      onClick={() => startCheckout(plan)}
                    >
                      {checkoutPlanId === plan.id ? (
                        <>
                          <Spinner size={16} />
                          {t('plans.startingCheckout')}
                        </>
                      ) : (
                        t('plans.upgradeNow')
                      )}
                    </button>

                    <button
                      type="button"
                      className="pt-btn pt-btn--ghost pt-btn--sm pt-btn--block"
                      disabled={checkoutPlanId !== null}
                      onClick={() => setTarget(plan)}
                    >
                      {t('plans.messageInstead')}
                    </button>
                  </div>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <UpgradeRequestModal plan={target} onClose={() => setTarget(null)} />
    </>
  )
}
