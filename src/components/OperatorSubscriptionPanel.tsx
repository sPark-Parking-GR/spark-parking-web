'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Check, CreditCard, SlidersHorizontal, UserRoundCog } from 'lucide-react'
import { SUBSCRIPTION_FEATURES } from '@spark/types'
import { Spinner } from './Spinner'
import { FieldInfo } from './FieldInfo'
import { Card, CardHead } from './portal/Card'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'
import { assignOperatorPlanAction, setOperatorOverrideAction } from '@/lib/operator-plan-actions'
import {
  FEATURE_LABEL_KEY,
  QUOTA_KEYS,
  STATUS_LABEL_KEY,
  SUBSCRIPTION_STATUSES,
  bpsToPercentInput,
  percentInputToBps,
} from '@/lib/operator-plan-schema'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import type { QuotaKey } from '@/lib/operator-plan-schema'
import type { OperatorPlanView, OperatorSubscriptionView } from '@/lib/operator-plan-api'
import type {
  EntitlementOverride,
  EntitlementSource,
  OperatorUsage,
  SubscriptionFeature,
  SubscriptionStatus,
} from '@spark/types'

interface Props {
  operatorId: string
  subscription: OperatorSubscriptionView
  plans: OperatorPlanView[]
}

const SOURCE_LABEL_KEY: Record<EntitlementSource, string> = {
  exempt: 'exempt',
  subscription: 'subscription',
  'subscription+override': 'subscriptionOverride',
  default: 'default',
  trial_expired: 'trialExpired',
}

const USAGE_ROWS: { quota: QuotaKey; usage: keyof OperatorUsage }[] = [
  { quota: 'maxFacilities', usage: 'facilities' },
  { quota: 'maxTariffPlans', usage: 'tariffPlans' },
  { quota: 'maxStaffSeats', usage: 'staffSeats' },
]

const STATUS_TONE: Record<SubscriptionStatus, Tone> = {
  TRIALING: 'blue',
  ACTIVE: 'good',
  PAST_DUE: 'bad',
  CANCELLED: 'neutral',
}

interface QuotaOverrideState {
  enabled: boolean
  value: number | null
}

interface OverrideState {
  quotas: Record<QuotaKey, QuotaOverrideState>
  commissionEnabled: boolean
  commissionBps: number
  featuresEnabled: boolean
  features: SubscriptionFeature[]
}

function buildOverrideState(override: EntitlementOverride | null): OverrideState {
  const quotaState = (key: QuotaKey): QuotaOverrideState => {
    const value = override?.[key]
    return value === undefined ? { enabled: false, value: 0 } : { enabled: true, value }
  }
  return {
    quotas: {
      maxFacilities: quotaState('maxFacilities'),
      maxTariffPlans: quotaState('maxTariffPlans'),
      maxStaffSeats: quotaState('maxStaffSeats'),
    },
    commissionEnabled: override?.commissionBps !== undefined,
    commissionBps: override?.commissionBps ?? 0,
    featuresEnabled: override?.features !== undefined,
    features: override?.features ?? [],
  }
}

// An override that names no key at all is not an empty deal, it is the absence of one — so
// clearing every checkbox sends null and removes the deviation rather than storing `{}`.
function toEntitlementOverride(state: OverrideState): EntitlementOverride | null {
  const override: EntitlementOverride = {}
  let named = false

  for (const key of QUOTA_KEYS) {
    const quota = state.quotas[key]
    if (quota.enabled) {
      override[key] = quota.value
      named = true
    }
  }
  if (state.commissionEnabled) {
    override.commissionBps = state.commissionBps
    named = true
  }
  if (state.featuresEnabled) {
    override.features = state.features
    named = true
  }

  return named ? override : null
}

function parseLimit(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

function limitInputValue(value: number | null): string {
  if (value === null || Number.isNaN(value)) return ''
  return String(value)
}

export function OperatorSubscriptionPanel({ operatorId, subscription, plans }: Props) {
  const t = useTranslations('operatorPlans')
  const format = useDashboardFormatters()
  const router = useRouter()
  const ids = useId()
  const planFieldId = `${ids}-plan`
  const statusFieldId = `${ids}-status`

  const [planId, setPlanId] = useState(() => subscription.planId ?? '')
  const [status, setStatus] = useState<SubscriptionStatus>(() => subscription.status ?? 'ACTIVE')
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assignDone, setAssignDone] = useState(false)
  const [assigning, startAssign] = useTransition()

  const [override, setOverride] = useState<OverrideState>(() =>
    buildOverrideState(subscription.entitlementOverride),
  )
  const [commissionInput, setCommissionInput] = useState(() =>
    bpsToPercentInput(subscription.entitlementOverride?.commissionBps ?? 0),
  )
  const [overrideError, setOverrideError] = useState<string | null>(null)
  const [overrideDone, setOverrideDone] = useState(false)
  const [savingOverride, startOverride] = useTransition()

  const setQuota = (key: QuotaKey, patch: Partial<QuotaOverrideState>) => {
    setOverride((prev) => ({
      ...prev,
      quotas: { ...prev.quotas, [key]: { ...prev.quotas[key], ...patch } },
    }))
  }

  const submitAssign = () => {
    setAssignError(null)
    setAssignDone(false)
    startAssign(async () => {
      const result = await assignOperatorPlanAction(operatorId, planId, status)
      if (!result.ok) {
        setAssignError(result.detail ?? t(result.errorKey))
        return
      }
      setAssignDone(true)
      router.refresh()
    })
  }

  const submitOverride = () => {
    setOverrideError(null)
    setOverrideDone(false)
    startOverride(async () => {
      const result = await setOperatorOverrideAction(operatorId, toEntitlementOverride(override))
      if (!result.ok) {
        setOverrideError(result.detail ?? t(result.errorKey))
        return
      }
      setOverrideDone(true)
      router.refresh()
    })
  }

  const selectablePlans = plans.filter(
    (plan) => plan.lifecycleStatus === 'ACTIVE' || plan.id === subscription.planId,
  )

  return (
    <div className="pt-col">
      <Card labelledBy={`${ids}-heading`}>
        <CardHead
          titleId={`${ids}-heading`}
          icon={<CreditCard size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('subscription.heading')}
        />
        <div className="pt-cbody">
          <dl className="pt-kv pt-kv--2">
            <div className="pt-kv__item">
              <dt>{t('subscription.currentPlan')}</dt>
              <dd>{subscription.planName ?? t('subscription.noPlan')}</dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('subscription.status')}</dt>
              <dd>
                {subscription.status ? (
                  <StatusPill tone={STATUS_TONE[subscription.status]} size="sm">
                    {t(`subscription.statusOptions.${STATUS_LABEL_KEY[subscription.status]}`)}
                  </StatusPill>
                ) : (
                  <StatusPill tone="neutral" size="sm">
                    {t('subscription.noStatus')}
                  </StatusPill>
                )}
              </dd>
            </div>
            <div className="pt-kv__item">
              <dt>
                <span className="pt-cluster">
                  {t('subscription.source')}
                  <FieldInfo text={t('subscription.info.source')} />
                </span>
              </dt>
              <dd>{t(`subscription.sources.${SOURCE_LABEL_KEY[subscription.source]}`)}</dd>
            </div>
            <div className="pt-kv__item">
              <dt>{t('subscription.commission')}</dt>
              <dd>
                {t('subscription.commissionValue', {
                  percent: bpsToPercentInput(subscription.entitlements.commissionBps),
                })}
              </dd>
            </div>
          </dl>
        </div>
        <div className="pt-tblwrap">
          <table className="pt-tbl">
            <thead>
              <tr>
                <th scope="col">{t('subscription.usageHeading')}</th>
                <th scope="col" className="pt-r">
                  {t('subscription.usageColumn')}
                </th>
              </tr>
            </thead>
            <tbody>
              {USAGE_ROWS.map((row) => {
                const limit = subscription.entitlements[row.quota]
                return (
                  <tr key={row.quota}>
                    <td>{t(`entitlements.${row.quota}`)}</td>
                    <td className="pt-r pt-num">
                      {t('subscription.usageValue', {
                        current: subscription.usage[row.usage],
                        limit: limit === null ? t('entitlements.unlimitedShort') : String(limit),
                      })}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card labelledBy={`${ids}-assign`}>
        <CardHead
          titleId={`${ids}-assign`}
          icon={<UserRoundCog size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('subscription.assign.heading')}
          sub={t('subscription.assign.description')}
        />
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
                disabled={assigning}
                onChange={(e) => setPlanId(e.target.value)}
              >
                <option value="">{t('subscription.assign.choosePlan')}</option>
                {selectablePlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} — {format.money(plan.priceCents, plan.currency)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={statusFieldId} label={t('subscription.assign.statusLabel')}>
              <select
                id={statusFieldId}
                className="pt-select"
                value={status}
                disabled={assigning}
                onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              >
                {SUBSCRIPTION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(`subscription.statusOptions.${STATUS_LABEL_KEY[value]}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <div className="pt-cfoot">
          <span className="pt-cstat" role="status">
            {assignDone && !assigning ? (
              <>
                <Check size={16} strokeWidth={2} aria-hidden="true" />
                <span>{t('subscription.assign.saved')}</span>
              </>
            ) : null}
          </span>
          <div className="pt-btns">
            <button
              type="button"
              className="pt-btn pt-btn--pri"
              disabled={assigning || planId === ''}
              aria-busy={assigning}
              onClick={submitAssign}
            >
              {assigning ? (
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
      </Card>

      <Card labelledBy={`${ids}-override`}>
        <CardHead
          titleId={`${ids}-override`}
          icon={<SlidersHorizontal size={20} strokeWidth={1.8} />}
          tone="amber"
          title={t('subscription.override.heading')}
          sub={t('subscription.override.description')}
        />
        <div className="pt-cbody pt-form">
          {overrideError ? (
            <Notice tone="bad" role="alert">
              {overrideError}
            </Notice>
          ) : null}

          {QUOTA_KEYS.map((key) => {
            const quota = override.quotas[key]
            const unlimited = quota.value === null
            return (
              <div className="pt-field" key={key}>
                <label className="pt-check">
                  <input
                    type="checkbox"
                    checked={quota.enabled}
                    disabled={savingOverride}
                    onChange={(e) => setQuota(key, { enabled: e.target.checked })}
                  />
                  {t(`entitlements.${key}`)}
                </label>
                {quota.enabled ? (
                  <div className="pt-grid2">
                    <input
                      className="pt-input"
                      type="number"
                      min={0}
                      step={1}
                      aria-label={t(`entitlements.${key}`)}
                      value={limitInputValue(quota.value)}
                      disabled={unlimited || savingOverride}
                      onChange={(e) => setQuota(key, { value: parseLimit(e.target.value) })}
                    />
                    <label className="pt-check">
                      <input
                        type="checkbox"
                        checked={unlimited}
                        disabled={savingOverride}
                        onChange={(e) => setQuota(key, { value: e.target.checked ? null : 0 })}
                      />
                      {t('entitlements.unlimited')}
                    </label>
                  </div>
                ) : null}
              </div>
            )
          })}

          <div className="pt-field">
            <label className="pt-check">
              <input
                type="checkbox"
                checked={override.commissionEnabled}
                disabled={savingOverride}
                onChange={(e) =>
                  setOverride((prev) => ({ ...prev, commissionEnabled: e.target.checked }))
                }
              />
              {t('entitlements.commission')}
            </label>
            {override.commissionEnabled ? (
              <div className="pt-affix">
                <input
                  className="pt-input"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  aria-label={t('entitlements.commission')}
                  value={commissionInput}
                  disabled={savingOverride}
                  onChange={(e) => {
                    setCommissionInput(e.target.value)
                    setOverride((prev) => ({
                      ...prev,
                      commissionBps: percentInputToBps(e.target.value),
                    }))
                  }}
                />
                <span aria-hidden="true">%</span>
              </div>
            ) : null}
          </div>

          <div className="pt-field">
            <label className="pt-check">
              <input
                type="checkbox"
                checked={override.featuresEnabled}
                disabled={savingOverride}
                onChange={(e) =>
                  setOverride((prev) => ({ ...prev, featuresEnabled: e.target.checked }))
                }
              />
              {t('entitlements.featuresLabel')}
            </label>
            {override.featuresEnabled ? (
              <div className="pt-cluster">
                {SUBSCRIPTION_FEATURES.map((feature) => (
                  <label className="pt-check" key={feature}>
                    <input
                      type="checkbox"
                      checked={override.features.includes(feature)}
                      disabled={savingOverride}
                      onChange={(e) =>
                        setOverride((prev) => ({
                          ...prev,
                          features: e.target.checked
                            ? [...new Set([...prev.features, feature])]
                            : prev.features.filter((item) => item !== feature),
                        }))
                      }
                    />
                    {t(`entitlements.features.${FEATURE_LABEL_KEY[feature]}`)}
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="pt-cfoot">
          <span className="pt-cstat" role="status">
            {overrideDone && !savingOverride ? (
              <>
                <Check size={16} strokeWidth={2} aria-hidden="true" />
                <span>{t('subscription.override.saved')}</span>
              </>
            ) : null}
          </span>
          <div className="pt-btns">
            <button
              type="button"
              className="pt-btn pt-btn--pri"
              disabled={savingOverride}
              aria-busy={savingOverride}
              onClick={submitOverride}
            >
              {savingOverride ? (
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
      </Card>
    </div>
  )
}
