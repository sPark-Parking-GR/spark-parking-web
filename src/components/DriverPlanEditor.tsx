'use client'

import { useActionState, useMemo, useReducer } from 'react'
import type { FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Gift, Tags } from 'lucide-react'
import { saveDriverPlanAction } from '@/lib/driver-plan-actions'
import {
  BILLING_INTERVALS,
  DRIVER_SUBSCRIPTION_FEATURES,
  amountToCents,
  bpsToPercent,
  centsToAmount,
  driverPlanDraftSchema,
  percentToBps,
} from '@/lib/driver-plan-types'
import { Card, CardHead } from './portal/Card'
import { CheckboxGroup } from './portal/CheckboxGroup'
import { EditorForm } from './portal/EditorForm'
import { NullableNumberField } from './portal/NullableNumberField'
import { SaveFooter } from './portal/SaveFooter'
import { useUnsavedChangesGuard } from './portal/useUnsavedChangesGuard'
import { SwitchField } from './portal/SwitchField'
import { PlanDetailsFields, PlanListingFields } from './subscription-plans/PlanFields'
import type { DriverPlanActionResult } from '@/lib/driver-plan-actions'
import type {
  DriverEntitlements,
  DriverPlanDraft,
  DriverSubscriptionFeature,
} from '@/lib/driver-plan-types'

interface Props {
  mode: 'create' | 'edit'
  planId?: string
  plan: DriverPlanDraft
}

const INITIAL_STATE: DriverPlanActionResult = { ok: true }

type Action =
  | { type: 'plan'; patch: Partial<DriverPlanDraft> }
  | { type: 'entitlements'; patch: Partial<DriverEntitlements> }
  | { type: 'reset'; draft: DriverPlanDraft }

function reducer(draft: DriverPlanDraft, action: Action): DriverPlanDraft {
  switch (action.type) {
    case 'plan':
      return { ...draft, ...action.patch }
    case 'entitlements':
      return { ...draft, entitlements: { ...draft.entitlements, ...action.patch } }
    case 'reset':
      return action.draft
    default:
      return draft
  }
}

export function DriverPlanEditor({ mode, planId, plan }: Props) {
  const t = useTranslations('driverPlans')
  const [draft, dispatch] = useReducer(reducer, plan)

  const boundSave = useMemo(() => saveDriverPlanAction.bind(null, planId ?? null), [planId])
  const [state, formAction, pending] = useActionState(boundSave, INITIAL_STATE)

  const clientValidation = useMemo(() => {
    const parsed = driverPlanDraftSchema.safeParse(draft)
    return parsed.success
      ? { ok: true as const, issues: [] as string[] }
      : { ok: false as const, issues: parsed.error.issues.map((i) => t(i.message)) }
  }, [draft, t])

  const draftJson = JSON.stringify(draft)
  const dirty = draftJson !== JSON.stringify(plan)
  const guard = useUnsavedChangesGuard(dirty && !pending)

  const { entitlements } = draft
  const noDiscount = entitlements.bookingDiscountBps === null
  const unlimitedCancellations = entitlements.freeCancellations === null

  function toggleFeature(feature: DriverSubscriptionFeature, checked: boolean) {
    const next = checked
      ? [...entitlements.features, feature]
      : entitlements.features.filter((f) => f !== feature)
    dispatch({ type: 'entitlements', patch: { features: next } })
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
      <input type="hidden" name="draft" value={draftJson} />
      {guard}

      <Card index={1} labelledBy="driver-plan-details">
        <CardHead
          titleId="driver-plan-details"
          icon={<Tags size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('meta.heading')}
        />
        <div className="pt-cbody pt-form">
          <PlanDetailsFields
            namespace="driverPlans"
            mode={mode}
            code={draft.code}
            name={draft.name}
            description={draft.description}
            price={centsToAmount(draft.priceCents)}
            currency={draft.currency}
            interval={draft.interval}
            intervalOptions={BILLING_INTERVALS.map((interval) => ({
              value: interval,
              label: t(`interval.${interval}`),
            }))}
            codeHelp={t('meta.info.codeImmutable')}
            onCode={(code) => dispatch({ type: 'plan', patch: { code } })}
            onName={(name) => dispatch({ type: 'plan', patch: { name } })}
            onDescription={(description) => dispatch({ type: 'plan', patch: { description } })}
            onPrice={(value) =>
              dispatch({ type: 'plan', patch: { priceCents: amountToCents(value) } })
            }
            onCurrency={(value) =>
              dispatch({ type: 'plan', patch: { currency: value.toUpperCase() } })
            }
            onInterval={(value) =>
              dispatch({
                type: 'plan',
                patch: { interval: value as DriverPlanDraft['interval'] },
              })
            }
          />
          <PlanListingFields
            isPublicLabel={t('meta.isPublic')}
            isPublicInfo={t('meta.info.isPublic')}
            sortOrderLabel={t('meta.sortOrder')}
            sortOrderInfo={t('meta.info.sortOrder')}
            isPublic={draft.isPublic}
            sortOrder={String(draft.sortOrder)}
            onIsPublic={(isPublic) => dispatch({ type: 'plan', patch: { isPublic } })}
            onSortOrder={(value) =>
              dispatch({ type: 'plan', patch: { sortOrder: Math.trunc(Number(value)) || 0 } })
            }
          />
        </div>
      </Card>

      <Card index={2} labelledBy="driver-plan-perks">
        <CardHead
          titleId="driver-plan-perks"
          icon={<Gift size={20} strokeWidth={1.8} />}
          tone="violet"
          title={t('entitlements.heading')}
          sub={t('entitlements.hint')}
        />
        <div className="pt-cbody pt-form">
          <div className="pt-grid2">
            <NullableNumberField
              id="plan-discount"
              label={t('entitlements.bookingDiscount')}
              info={t('entitlements.info.bookingDiscount')}
              value={noDiscount ? '' : bpsToPercent(entitlements.bookingDiscountBps as number)}
              placeholder={noDiscount ? t('entitlements.noDiscount') : undefined}
              step={0.01}
              max={100}
              inputMode="decimal"
              off={noDiscount}
              offLabel={t('entitlements.noDiscount')}
              onChange={(value) =>
                dispatch({
                  type: 'entitlements',
                  patch: { bookingDiscountBps: percentToBps(value) },
                })
              }
              onOffChange={(off) =>
                dispatch({ type: 'entitlements', patch: { bookingDiscountBps: off ? null : 0 } })
              }
            />
            <NullableNumberField
              id="plan-free-cancellations"
              label={t('entitlements.freeCancellations')}
              info={t('entitlements.info.freeCancellations')}
              value={unlimitedCancellations ? '' : String(entitlements.freeCancellations)}
              placeholder={unlimitedCancellations ? t('entitlements.unlimited') : undefined}
              off={unlimitedCancellations}
              offLabel={t('entitlements.unlimited')}
              onChange={(value) =>
                dispatch({
                  type: 'entitlements',
                  patch: { freeCancellations: Math.trunc(Number(value)) || 0 },
                })
              }
              onOffChange={(off) =>
                dispatch({ type: 'entitlements', patch: { freeCancellations: off ? null : 0 } })
              }
            />
          </div>

          <SwitchField
            id="plan-fee-waived"
            label={t('entitlements.bookingFeeWaived')}
            info={t('entitlements.info.bookingFeeWaived')}
            checked={entitlements.bookingFeeWaived}
            onChange={(bookingFeeWaived) =>
              dispatch({ type: 'entitlements', patch: { bookingFeeWaived } })
            }
          />

          <CheckboxGroup
            legend={t('entitlements.features')}
            info={t('entitlements.info.features')}
            options={DRIVER_SUBSCRIPTION_FEATURES.map((feature) => ({
              value: feature,
              label: t(`entitlements.featureLabels.${feature}`),
            }))}
            selected={entitlements.features}
            onToggle={(feature, checked) =>
              toggleFeature(feature as DriverSubscriptionFeature, checked)
            }
          />
        </div>
        <SaveFooter
          dirty={dirty}
          pending={pending}
          disabled={!clientValidation.ok}
          saveLabel={mode === 'create' ? t('editor.createPlan') : undefined}
          onDiscard={() => dispatch({ type: 'reset', draft: plan })}
        />
      </Card>
    </EditorForm>
  )
}
