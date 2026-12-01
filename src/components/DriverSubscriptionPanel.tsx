'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { CreditCard, SlidersHorizontal, UserRoundCog } from 'lucide-react'
import { Spinner } from './Spinner'
import { Card, CardHead } from './portal/Card'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'
import {
  assignDriverSubscriptionAction,
  setDriverEntitlementOverrideAction,
} from '@/lib/driver-plan-actions'
import {
  DRIVER_SUBSCRIPTION_FEATURES,
  DRIVER_SUBSCRIPTION_STATUSES,
  ENTITLEMENT_KEYS,
  bpsToPercent,
  percentToBps,
} from '@/lib/driver-plan-types'
import type {
  DriverEntitlementOverride,
  DriverEntitlements,
  DriverSubscriptionDetail,
  DriverSubscriptionFeature,
  DriverSubscriptionStatus,
} from '@/lib/driver-plan-types'

export interface DriverPlanOption {
  id: string
  code: string
  name: string
  priceCents: number
  currency: string
}

interface Props {
  userId: string
  subscription: DriverSubscriptionDetail
  plans: DriverPlanOption[]
}

type OverrideKey = keyof DriverEntitlements

const STATUS_TONE: Record<DriverSubscriptionStatus, Tone> = {
  TRIALING: 'blue',
  ACTIVE: 'good',
  PAST_DUE: 'bad',
  CANCELLED: 'neutral',
}

function seedValues(subscription: DriverSubscriptionDetail): DriverEntitlements {
  const override = subscription.entitlementOverride
  return {
    bookingDiscountBps:
      override?.bookingDiscountBps !== undefined
        ? override.bookingDiscountBps
        : subscription.entitlements.bookingDiscountBps,
    bookingFeeWaived: override?.bookingFeeWaived ?? subscription.entitlements.bookingFeeWaived,
    freeCancellations:
      override?.freeCancellations !== undefined
        ? override.freeCancellations
        : subscription.entitlements.freeCancellations,
    features: override?.features ?? subscription.entitlements.features,
  }
}

function seedEnabled(subscription: DriverSubscriptionDetail): Record<OverrideKey, boolean> {
  const override = subscription.entitlementOverride
  return {
    bookingDiscountBps: override?.bookingDiscountBps !== undefined,
    bookingFeeWaived: override?.bookingFeeWaived !== undefined,
    freeCancellations: override?.freeCancellations !== undefined,
    features: override?.features !== undefined,
  }
}

export function DriverSubscriptionPanel({ userId, subscription, plans }: Props) {
  const t = useTranslations('driverPlans')
  const format = useDashboardFormatters()
  const router = useRouter()
  const ids = useId()
  const planFieldId = `${ids}-plan`
  const statusFieldId = `${ids}-status`

  const [planId, setPlanId] = useState(subscription.planId ?? plans[0]?.id ?? '')
  const [status, setStatus] = useState<DriverSubscriptionStatus>(subscription.status ?? 'ACTIVE')
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assignPending, startAssign] = useTransition()

  const [enabled, setEnabled] = useState(() => seedEnabled(subscription))
  const [values, setValues] = useState(() => seedValues(subscription))
  const [overrideError, setOverrideError] = useState<string | null>(null)
  const [overridePending, startOverride] = useTransition()

  const hasSubscription = subscription.subscriptionId !== null
  const noDiscount = values.bookingDiscountBps === null
  const unlimitedCancellations = values.freeCancellations === null

  const date = (iso: string) =>
    format.dateTime(new Date(iso), { day: '2-digit', month: 'short', year: 'numeric' })

  const patchValues = (patch: Partial<DriverEntitlements>) =>
    setValues((prev) => ({ ...prev, ...patch }))

  const toggleFeature = (feature: DriverSubscriptionFeature, checked: boolean) =>
    patchValues({
      features: checked
        ? [...values.features, feature]
        : values.features.filter((f) => f !== feature),
    })

  const submitAssign = () => {
    setAssignError(null)
    startAssign(async () => {
      const result = await assignDriverSubscriptionAction(userId, planId, status)
      if (!result.ok) {
        setAssignError(result.detail ?? t(result.errorKey))
        return
      }
      router.refresh()
    })
  }

  const submitOverride = (clear: boolean) => {
    setOverrideError(null)
    const payload: DriverEntitlementOverride | null = clear
      ? null
      : ENTITLEMENT_KEYS.reduce<DriverEntitlementOverride>((acc, key) => {
          if (!enabled[key]) return acc
          switch (key) {
            case 'bookingDiscountBps':
              return { ...acc, bookingDiscountBps: values.bookingDiscountBps }
            case 'bookingFeeWaived':
              return { ...acc, bookingFeeWaived: values.bookingFeeWaived }
            case 'freeCancellations':
              return { ...acc, freeCancellations: values.freeCancellations }
            case 'features':
              return { ...acc, features: values.features }
          }
        }, {})

    startOverride(async () => {
      const result = await setDriverEntitlementOverrideAction(
        userId,
        payload !== null && Object.keys(payload).length === 0 ? null : payload,
      )
      if (!result.ok) {
        setOverrideError(result.detail ?? t(result.errorKey))
        return
      }
      if (clear) {
        setEnabled({
          bookingDiscountBps: false,
          bookingFeeWaived: false,
          freeCancellations: false,
          features: false,
        })
      }
      router.refresh()
    })
  }

  const effective = subscription.entitlements

  return (
    <div className="pt-col">
      <Card labelledBy={`${ids}-heading`}>
        <CardHead
          titleId={`${ids}-heading`}
          icon={<CreditCard size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('subscription.title')}
        />
        <div className="pt-cbody pt-stack">
          {hasSubscription ? (
            <dl className="pt-kv pt-kv--2">
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.plan')}</dt>
                <dd>{subscription.planName ?? subscription.planCode ?? '—'}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.status')}</dt>
                <dd>
                  {subscription.status ? (
                    <StatusPill tone={STATUS_TONE[subscription.status]} size="sm">
                      {t(`status.${subscription.status}`)}
                    </StatusPill>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.period')}</dt>
                <dd>
                  {subscription.currentPeriodStart ? date(subscription.currentPeriodStart) : '—'}
                  {' – '}
                  {subscription.currentPeriodEnd
                    ? date(subscription.currentPeriodEnd)
                    : t('subscription.openEnded')}
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.trialEndsAt')}</dt>
                <dd>
                  {subscription.trialEndsAt
                    ? date(subscription.trialEndsAt)
                    : t('subscription.none')}
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.cancelAtPeriodEnd')}</dt>
                <dd>
                  {subscription.cancelAtPeriodEnd ? t('subscription.yes') : t('subscription.no')}
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('subscription.fields.provider')}</dt>
                <dd className="pt-mono">
                  {subscription.providerSubscriptionId ?? t('subscription.none')}
                </dd>
              </div>
            </dl>
          ) : (
            <Notice tone="info">{t('subscription.freeTier')}</Notice>
          )}

          <dl className="pt-kv pt-kv--2">
            <div className="pt-kv__item">
              <dt>{t('entitlements.bookingDiscount')}</dt>
              <dd>
                {effective.bookingDiscountBps === null
                  ? t('entitlements.noDiscount')
                  : `${bpsToPercent(effective.bookingDiscountBps)}%`}
              </dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('entitlements.bookingFeeWaived')}</dt>
              <dd>{effective.bookingFeeWaived ? t('subscription.yes') : t('subscription.no')}</dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('entitlements.freeCancellations')}</dt>
              <dd>
                {effective.freeCancellations === null
                  ? t('entitlements.unlimited')
                  : effective.freeCancellations}
              </dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('entitlements.features')}</dt>
              <dd>
                {effective.features.length === 0
                  ? t('subscription.none')
                  : effective.features
                      .map((feature) => t(`entitlements.featureLabels.${feature}`))
                      .join(', ')}
              </dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('subscription.fields.source')}</dt>
              <dd>{t(`subscription.source.${subscription.source}`)}</dd>
            </div>
          </dl>
        </div>
      </Card>

      <Card labelledBy={`${ids}-assign`}>
        <CardHead
          titleId={`${ids}-assign`}
          icon={<UserRoundCog size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('subscription.assign.heading')}
          sub={t('subscription.assign.hint')}
        />
        {plans.length === 0 ? (
          <div className="pt-cbody">
            <Notice tone="info">{t('subscription.assign.noPlans')}</Notice>
          </div>
        ) : (
          <>
            <div className="pt-cbody pt-form">
              {assignError ? (
                <Notice tone="bad" role="alert">
                  {assignError}
                </Notice>
              ) : null}

              <div className="pt-grid2">
                <Field id={planFieldId} label={t('subscription.assign.planLabel')}>
                  <select
                    id={planFieldId}
                    className="pt-select"
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    disabled={assignPending}
                  >
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} · {format.money(plan.priceCents, plan.currency)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id={statusFieldId} label={t('subscription.assign.statusLabel')}>
                  <select
                    id={statusFieldId}
                    className="pt-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DriverSubscriptionStatus)}
                    disabled={assignPending}
                  >
                    {DRIVER_SUBSCRIPTION_STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {t(`status.${value}`)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
            <div className="pt-cfoot">
              <div className="pt-btns">
                <button
                  type="button"
                  className="pt-btn pt-btn--pri"
                  disabled={assignPending || !planId}
                  aria-busy={assignPending}
                  onClick={submitAssign}
                >
                  {assignPending ? (
                    <>
                      <Spinner size={15} />
                      {t('subscription.assign.saving')}
                    </>
                  ) : (
                    t('subscription.assign.submit')
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Card labelledBy={`${ids}-override`}>
        <CardHead
          titleId={`${ids}-override`}
          icon={<SlidersHorizontal size={20} strokeWidth={1.8} />}
          tone="amber"
          title={t('subscription.override.heading')}
          sub={t('subscription.override.hint')}
        />
        {!hasSubscription ? (
          <div className="pt-cbody">
            <Notice tone="info">{t('subscription.override.needsPlan')}</Notice>
          </div>
        ) : (
          <>
            <div className="pt-cbody pt-form">
              {overrideError ? (
                <Notice tone="bad" role="alert">
                  {overrideError}
                </Notice>
              ) : null}

              <div className="pt-grid2">
                <div className="pt-field">
                  <label className="pt-check">
                    <input
                      type="checkbox"
                      checked={enabled.bookingDiscountBps}
                      onChange={(e) =>
                        setEnabled({ ...enabled, bookingDiscountBps: e.target.checked })
                      }
                    />
                    {t('entitlements.bookingDiscount')}
                  </label>
                  <div className="pt-affix">
                    <input
                      className="pt-input"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      inputMode="decimal"
                      aria-label={t('entitlements.bookingDiscount')}
                      disabled={!enabled.bookingDiscountBps || noDiscount || overridePending}
                      value={noDiscount ? '' : bpsToPercent(values.bookingDiscountBps as number)}
                      onChange={(e) =>
                        patchValues({ bookingDiscountBps: percentToBps(e.target.value) })
                      }
                    />
                    <span aria-hidden="true">%</span>
                  </div>
                  <label className="pt-check">
                    <input
                      type="checkbox"
                      checked={noDiscount}
                      disabled={!enabled.bookingDiscountBps || overridePending}
                      onChange={(e) =>
                        patchValues({ bookingDiscountBps: e.target.checked ? null : 0 })
                      }
                    />
                    {t('entitlements.noDiscount')}
                  </label>
                </div>

                <div className="pt-field">
                  <label className="pt-check">
                    <input
                      type="checkbox"
                      checked={enabled.freeCancellations}
                      onChange={(e) =>
                        setEnabled({ ...enabled, freeCancellations: e.target.checked })
                      }
                    />
                    {t('entitlements.freeCancellations')}
                  </label>
                  <input
                    className="pt-input"
                    type="number"
                    step="1"
                    min="0"
                    aria-label={t('entitlements.freeCancellations')}
                    disabled={
                      !enabled.freeCancellations || unlimitedCancellations || overridePending
                    }
                    value={unlimitedCancellations ? '' : (values.freeCancellations as number)}
                    onChange={(e) =>
                      patchValues({ freeCancellations: Math.trunc(Number(e.target.value)) || 0 })
                    }
                  />
                  <label className="pt-check">
                    <input
                      type="checkbox"
                      checked={unlimitedCancellations}
                      disabled={!enabled.freeCancellations || overridePending}
                      onChange={(e) =>
                        patchValues({ freeCancellations: e.target.checked ? null : 0 })
                      }
                    />
                    {t('entitlements.unlimited')}
                  </label>
                </div>
              </div>

              <div className="pt-field">
                <label className="pt-check">
                  <input
                    type="checkbox"
                    checked={enabled.bookingFeeWaived}
                    onChange={(e) => setEnabled({ ...enabled, bookingFeeWaived: e.target.checked })}
                  />
                  {t('entitlements.bookingFeeWaived')}
                </label>
                <label className="pt-check">
                  <input
                    type="checkbox"
                    role="switch"
                    className="pt-switch"
                    checked={values.bookingFeeWaived}
                    disabled={!enabled.bookingFeeWaived || overridePending}
                    onChange={(e) => patchValues({ bookingFeeWaived: e.target.checked })}
                  />
                  {values.bookingFeeWaived ? t('subscription.yes') : t('subscription.no')}
                </label>
              </div>

              <div className="pt-field">
                <label className="pt-check">
                  <input
                    type="checkbox"
                    checked={enabled.features}
                    onChange={(e) => setEnabled({ ...enabled, features: e.target.checked })}
                  />
                  {t('entitlements.features')}
                </label>
                <div className="pt-cluster">
                  {DRIVER_SUBSCRIPTION_FEATURES.map((feature) => (
                    <label key={feature} className="pt-check">
                      <input
                        type="checkbox"
                        checked={values.features.includes(feature)}
                        disabled={!enabled.features || overridePending}
                        onChange={(e) => toggleFeature(feature, e.target.checked)}
                      />
                      {t(`entitlements.featureLabels.${feature}`)}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="pt-cfoot">
              <div className="pt-btns">
                <button
                  type="button"
                  className="pt-btn"
                  disabled={overridePending || subscription.entitlementOverride === null}
                  onClick={() => submitOverride(true)}
                >
                  {t('subscription.override.clear')}
                </button>
                <button
                  type="button"
                  className="pt-btn pt-btn--pri"
                  disabled={overridePending}
                  aria-busy={overridePending}
                  onClick={() => submitOverride(false)}
                >
                  {overridePending ? (
                    <>
                      <Spinner size={15} />
                      {t('subscription.override.saving')}
                    </>
                  ) : (
                    t('subscription.override.submit')
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
