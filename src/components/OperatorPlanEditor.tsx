'use client'

import { useActionState, useMemo, useReducer, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ChartLine, Eye, SlidersHorizontal, Tags } from 'lucide-react'
import {
  ANALYTICS_AUDIENCES,
  ANALYTICS_SECTIONS_BY_AUDIENCE,
  SUBSCRIPTION_FEATURES,
} from '@spark/types'
import { saveOperatorPlanAction } from '@/lib/operator-plan-actions'
import {
  BILLING_INTERVALS,
  FEATURE_LABEL_KEY,
  QUOTA_KEYS,
  amountInputToCents,
  bpsToPercentInput,
  centsToAmountInput,
  operatorPlanDraftSchema,
  TRIAL_PLAN_CODE,
  trialDaysInputToValue,
  percentInputToBps,
} from '@/lib/operator-plan-schema'
import { Card, CardHead } from './portal/Card'
import { CheckboxGroup } from './portal/CheckboxGroup'
import { EditorForm } from './portal/EditorForm'
import { Field } from './portal/Field'
import { NullableNumberField } from './portal/NullableNumberField'
import { SaveFooter } from './portal/SaveFooter'
import { useUnsavedChangesGuard } from './portal/useUnsavedChangesGuard'
import { PlanDetailsFields, PlanListingFields } from './subscription-plans/PlanFields'
import type { QuotaKey } from '@/lib/operator-plan-schema'
import type { OperatorPlanActionResult } from '@/lib/operator-plan-actions'
import type { OperatorPlanDraft } from '@/lib/operator-plan-api'
import type {
  AnalyticsAudience,
  AnalyticsSection,
  BillingInterval,
  Entitlements,
  SubscriptionFeature,
} from '@spark/types'

interface Props {
  mode: 'create' | 'edit'
  planId?: string
  plan: OperatorPlanDraft
}

const INITIAL_STATE: OperatorPlanActionResult = { ok: true }

type Action =
  | { type: 'meta'; patch: Partial<OperatorPlanDraft> }
  | { type: 'entitlements'; patch: Partial<Entitlements> }
  | { type: 'quota'; key: QuotaKey; value: number | null }
  | { type: 'feature'; feature: SubscriptionFeature; enabled: boolean }
  | { type: 'analytics'; audience: AnalyticsAudience; section: AnalyticsSection; enabled: boolean }
  | { type: 'reset'; draft: OperatorPlanDraft }

function reducer(draft: OperatorPlanDraft, action: Action): OperatorPlanDraft {
  switch (action.type) {
    case 'meta':
      return { ...draft, ...action.patch }
    case 'entitlements':
      return { ...draft, entitlements: { ...draft.entitlements, ...action.patch } }
    case 'quota': {
      const entitlements: Entitlements = { ...draft.entitlements }
      entitlements[action.key] = action.value
      return { ...draft, entitlements }
    }
    case 'feature': {
      const features = action.enabled
        ? [...new Set([...draft.entitlements.features, action.feature])]
        : draft.entitlements.features.filter((feature) => feature !== action.feature)
      return { ...draft, entitlements: { ...draft.entitlements, features } }
    }
    case 'analytics': {
      const current = draft.entitlements.analytics[action.audience]
      const next = action.enabled
        ? ANALYTICS_SECTIONS_BY_AUDIENCE[action.audience].filter(
            (section) => section === action.section || current.includes(section),
          )
        : current.filter((section) => section !== action.section)
      return {
        ...draft,
        entitlements: {
          ...draft.entitlements,
          analytics: { ...draft.entitlements.analytics, [action.audience]: next },
        },
      }
    }
    case 'reset':
      return action.draft
    default:
      return draft
  }
}

function parseLimit(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

function limitInputValue(value: number | null): string {
  if (value === null || Number.isNaN(value)) return ''
  return String(value)
}

function initialLimits(plan: OperatorPlanDraft): Record<QuotaKey, number> {
  return {
    maxFacilities: plan.entitlements.maxFacilities ?? 0,
    maxTariffPlans: plan.entitlements.maxTariffPlans ?? 0,
    maxStaffSeats: plan.entitlements.maxStaffSeats ?? 0,
  }
}

export function OperatorPlanEditor({ mode, planId, plan }: Props) {
  const t = useTranslations('operatorPlans')
  const [draft, dispatch] = useReducer(reducer, plan)

  const boundSave = useMemo(() => saveOperatorPlanAction.bind(null, planId ?? null), [planId])
  const [state, formAction, pending] = useActionState(boundSave, INITIAL_STATE)
  const [priceInput, setPriceInput] = useState(() => centsToAmountInput(plan.priceCents))
  const [trialDaysInput, setTrialDaysInput] = useState(() =>
    plan.trialDays === null ? '' : String(plan.trialDays),
  )
  const [commissionInput, setCommissionInput] = useState(() =>
    bpsToPercentInput(plan.entitlements.commissionBps),
  )
  // Restores the number an admin had typed when they toggle "Unlimited" off again, so the
  // checkbox is a reversible view of the same field rather than a destructive one.
  const lastLimits = useRef<Record<QuotaKey, number>>(initialLimits(plan))

  const clientValidation = useMemo(() => {
    const parsed = operatorPlanDraftSchema.safeParse(draft)
    return parsed.success
      ? { ok: true as const, issues: [] as string[] }
      : { ok: false as const, issues: parsed.error.issues.map((issue) => t(issue.message)) }
  }, [draft, t])

  const draftKey = JSON.stringify(draft)
  const dirty = draftKey !== JSON.stringify(plan)
  const guard = useUnsavedChangesGuard(dirty && !pending)

  function setQuota(key: QuotaKey, value: number | null) {
    if (value !== null && Number.isFinite(value)) {
      lastLimits.current[key] = value
    }
    dispatch({ type: 'quota', key, value })
  }

  function discard() {
    dispatch({ type: 'reset', draft: plan })
    setPriceInput(centsToAmountInput(plan.priceCents))
    setCommissionInput(bpsToPercentInput(plan.entitlements.commissionBps))
    setTrialDaysInput(plan.trialDays === null ? '' : String(plan.trialDays))
    lastLimits.current = initialLimits(plan)
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    if (!clientValidation.ok) {
      e.preventDefault()
    }
  }

  return (
    <EditorForm
      action={formAction}
      onSubmit={handleSubmit}
      serverError={!state.ok ? (state.detail ?? t(state.errorKey)) : null}
      issues={Array.from(new Set(clientValidation.issues))}
      issuesTitle={t('editor.fixBeforeSaving')}
    >
      <input type="hidden" name="draft" value={draftKey} />
      {guard}

      <Card index={1} labelledBy="operator-plan-details">
        <CardHead
          titleId="operator-plan-details"
          icon={<Tags size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('meta.heading')}
        />
        <div className="pt-cbody pt-form">
          <PlanDetailsFields
            namespace="operatorPlans"
            mode={mode}
            code={draft.code}
            name={draft.name}
            description={draft.description}
            price={priceInput}
            currency={draft.currency}
            interval={draft.interval}
            intervalOptions={BILLING_INTERVALS.map((interval) => ({
              value: interval,
              label: t(`meta.intervalOptions.${interval === 'MONTHLY' ? 'monthly' : 'yearly'}`),
            }))}
            codeHelp={t('meta.codeImmutable')}
            onCode={(value) => dispatch({ type: 'meta', patch: { code: value.toLowerCase() } })}
            onName={(name) => dispatch({ type: 'meta', patch: { name } })}
            onDescription={(description) => dispatch({ type: 'meta', patch: { description } })}
            onPrice={(value) => {
              setPriceInput(value)
              dispatch({ type: 'meta', patch: { priceCents: amountInputToCents(value) } })
            }}
            onCurrency={(value) =>
              dispatch({ type: 'meta', patch: { currency: value.toUpperCase() } })
            }
            onInterval={(value) =>
              dispatch({ type: 'meta', patch: { interval: value as BillingInterval } })
            }
          />
        </div>
      </Card>

      <Card index={2} labelledBy="operator-plan-entitlements">
        <CardHead
          titleId="operator-plan-entitlements"
          icon={<SlidersHorizontal size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('entitlements.heading')}
          sub={t('entitlements.hint')}
        />
        <div className="pt-cbody pt-form">
          <div className="pt-grid3">
            {QUOTA_KEYS.map((key) => {
              const value = draft.entitlements[key]
              const unlimited = value === null
              return (
                <NullableNumberField
                  key={key}
                  id={`plan-${key}`}
                  label={t(`entitlements.${key}`)}
                  info={t(`entitlements.info.${key}`)}
                  value={limitInputValue(value)}
                  off={unlimited}
                  offLabel={t('entitlements.unlimited')}
                  onChange={(next) => setQuota(key, parseLimit(next))}
                  onOffChange={(off) => setQuota(key, off ? null : lastLimits.current[key])}
                />
              )
            })}
          </div>

          <div className="pt-grid2">
            <Field
              id="plan-commission"
              label={t('entitlements.commission')}
              info={t('entitlements.info.commissionBps')}
            >
              <input
                id="plan-commission"
                className="pt-input"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={commissionInput}
                onChange={(e) => {
                  setCommissionInput(e.target.value)
                  dispatch({
                    type: 'entitlements',
                    patch: { commissionBps: percentInputToBps(e.target.value) },
                  })
                }}
              />
            </Field>
          </div>

          <Field
            id="plan-trial-days"
            label={t('entitlements.trialDays')}
            info={t('entitlements.info.trialDays')}
            required={draft.code === TRIAL_PLAN_CODE}
          >
            <input
              id="plan-trial-days"
              className="pt-input"
              type="number"
              min={0}
              max={365}
              step={1}
              value={trialDaysInput}
              onChange={(e) => {
                setTrialDaysInput(e.target.value)
                dispatch({
                  type: 'meta',
                  patch: { trialDays: trialDaysInputToValue(e.target.value) },
                })
              }}
            />
          </Field>

          <CheckboxGroup
            legend={t('entitlements.featuresLabel')}
            info={t('entitlements.info.features')}
            options={SUBSCRIPTION_FEATURES.map((feature) => ({
              value: feature,
              label: t(`entitlements.features.${FEATURE_LABEL_KEY[feature]}`),
            }))}
            selected={draft.entitlements.features}
            onToggle={(feature, enabled) =>
              dispatch({ type: 'feature', feature: feature as SubscriptionFeature, enabled })
            }
          />
        </div>
      </Card>

      <Card index={3} labelledBy="operator-plan-analytics">
        <CardHead
          titleId="operator-plan-analytics"
          icon={<ChartLine size={20} strokeWidth={1.8} />}
          tone="cyan"
          title={t('analytics.heading')}
          sub={t('analytics.hint')}
        />
        <div className="pt-cbody pt-form">
          <div className="pt-grid2">
            {ANALYTICS_AUDIENCES.map((audience) => (
              <CheckboxGroup
                key={audience}
                legend={t(`analytics.audiences.${audience}`)}
                options={ANALYTICS_SECTIONS_BY_AUDIENCE[audience].map((section) => ({
                  value: section,
                  label: t(`analytics.sections.${section}`),
                }))}
                selected={draft.entitlements.analytics[audience]}
                onToggle={(section, enabled) =>
                  dispatch({
                    type: 'analytics',
                    audience,
                    section: section as AnalyticsSection,
                    enabled,
                  })
                }
              />
            ))}
          </div>
        </div>
      </Card>

      <Card index={4} labelledBy="operator-plan-visibility">
        <CardHead
          titleId="operator-plan-visibility"
          icon={<Eye size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('visibility.heading')}
        />
        <div className="pt-cbody pt-form">
          <PlanListingFields
            isPublicLabel={t('visibility.isPublic')}
            isPublicInfo={t('visibility.info.isPublic')}
            sortOrderLabel={t('visibility.sortOrder')}
            sortOrderInfo={t('visibility.info.sortOrder')}
            isPublic={draft.isPublic}
            sortOrder={Number.isNaN(draft.sortOrder) ? '' : String(draft.sortOrder)}
            onIsPublic={(isPublic) => dispatch({ type: 'meta', patch: { isPublic } })}
            onSortOrder={(value) =>
              dispatch({ type: 'meta', patch: { sortOrder: parseLimit(value) } })
            }
          />
        </div>
        <SaveFooter
          dirty={dirty}
          pending={pending}
          disabled={!clientValidation.ok}
          saveLabel={mode === 'create' ? t('editor.createPlan') : undefined}
          onDiscard={discard}
        />
      </Card>
    </EditorForm>
  )
}
