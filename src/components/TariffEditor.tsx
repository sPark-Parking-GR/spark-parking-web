'use client'

import { useActionState, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Building2 } from 'lucide-react'
import { saveTariffPlanAction } from '@/lib/tariff-actions'
import { simulateTariffAction } from '@/lib/tariff-actions'
import { tariffDraftSchema, buildRateGrid } from '@/lib/tariff-schema'
import { PlanMetaFields } from './PlanMetaFields'
import { UpgradeLink } from './PlanGate'
import { WindowsEditor } from './WindowsEditor'
import { TiersEditor } from './TiersEditor'
import { RateGrid } from './RateGrid'
import { CapsEditor } from './CapsEditor'
import { QuoteSimulator, QuoteTotalBar } from './QuoteSimulator'
import { DefaultReplacementModal } from './DefaultReplacementModal'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { SaveFooter } from '@/components/portal/SaveFooter'
import { useUnsavedChangesGuard } from '@/components/portal/useUnsavedChangesGuard'
import type { TariffActionResult, SimulateActionResult } from '@/lib/tariff-actions'
import type {
  TariffCap,
  TariffDraft,
  TariffPlanListItem,
  TariffTier,
  TariffWindow,
} from '@/lib/tariff-api'
import type { VehicleType } from '@spark/types'

interface Props {
  mode: 'create' | 'edit'
  planId?: string
  plan?: TariffDraft
  plans?: TariffPlanListItem[]
  isPlatformAdmin?: boolean
  /** Where a successful create goes instead of the tariff list (the setup wizard). */
  returnTo?: string
}

const INITIAL_STATE: TariffActionResult = { ok: true }
const SIM_DEBOUNCE_MS = 400

type Action =
  | { type: 'meta'; patch: Partial<TariffDraft> }
  | { type: 'windows'; windows: TariffWindow[] }
  | { type: 'tiers'; tiers: TariffTier[] }
  | { type: 'rate'; tierKey: string; windowKey: string; priceCents: number }
  | { type: 'currency'; currency: string }
  | { type: 'caps'; caps: TariffCap[] }
  | { type: 'reset'; draft: TariffDraft }

function planCurrency(draft: TariffDraft): string {
  return draft.rates[0]?.currency ?? 'EUR'
}

// WHY: tiers/windows define the grid shape; any structural edit re-runs
// buildRateGrid so new (tier×window) cells appear blank and orphaned cells drop,
// keeping rates a complete matrix in lock-step with the axes.
function reducer(draft: TariffDraft, action: Action): TariffDraft {
  switch (action.type) {
    case 'meta': {
      const merged = { ...draft, ...action.patch }
      if (action.patch.vehicleTypes && action.patch.vehicleTypes.length > 0 && draft.isDefault) {
        merged.isDefault = false
      }
      return merged
    }
    case 'windows':
      return {
        ...draft,
        windows: action.windows,
        rates: buildRateGrid(draft.tiers, action.windows, draft.rates, planCurrency(draft)),
      }
    case 'tiers':
      return {
        ...draft,
        tiers: action.tiers,
        rates: buildRateGrid(action.tiers, draft.windows, draft.rates, planCurrency(draft)),
      }
    case 'rate':
      return {
        ...draft,
        rates: draft.rates.map((r) =>
          r.tierKey === action.tierKey && r.windowKey === action.windowKey
            ? { ...r, priceCents: action.priceCents }
            : r,
        ),
      }
    case 'currency':
      return { ...draft, rates: draft.rates.map((r) => ({ ...r, currency: action.currency })) }
    case 'caps':
      return { ...draft, caps: action.caps }
    case 'reset':
      return action.draft
    default:
      return draft
  }
}

function defaultSimWindow(): { startsAt: string; endsAt: string } {
  const start = new Date()
  start.setMinutes(0, 0, 0)
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  return { startsAt: fmt(start), endsAt: fmt(end) }
}

export function TariffEditor({
  mode,
  planId,
  plan,
  plans,
  isPlatformAdmin = false,
  returnTo,
}: Props) {
  const t = useTranslations('tariffs')
  const router = useRouter()
  const [draft, dispatch] = useReducer(reducer, plan as TariffDraft)
  const [baseline] = useState(() => JSON.stringify(plan))
  const [resetCount, setResetCount] = useState(0)
  const [newDefaultPlanId, setNewDefaultPlanId] = useState<string | undefined>(undefined)
  const formRef = useRef<HTMLFormElement>(null)

  const boundSave = useMemo(
    () => saveTariffPlanAction.bind(null, planId ?? null, newDefaultPlanId),
    [planId, newDefaultPlanId],
  )
  const [state, formAction, pending] = useActionState(boundSave, INITIAL_STATE)

  const trialExpired = !state.ok && state.errorKey === 'errors.trialExpired'
  useEffect(() => {
    // The create page swaps the editor for the plan picker once the trial is over.
    if (trialExpired && mode === 'create') router.refresh()
  }, [trialExpired, mode, router])

  const replacementCandidates = useMemo(
    () =>
      (plans ?? [])
        .filter((p) => p.id !== planId && p.isActive && p.vehicleTypes.length === 0)
        .map((p) => ({ id: p.id, name: p.name })),
    [plans, planId],
  )

  function handleReplacementConfirm(candidateId: string) {
    setNewDefaultPlanId(candidateId)
  }

  // WHY: rebinding formAction with the chosen replacement id doesn't itself
  // resubmit the form — request it explicitly once the new bound action is live.
  useEffect(() => {
    if (newDefaultPlanId) {
      formRef.current?.requestSubmit()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundSave])

  const simWindow = useMemo(defaultSimWindow, [])
  const [startsAt, setStartsAt] = useState(simWindow.startsAt)
  const [endsAt, setEndsAt] = useState(simWindow.endsAt)
  const [vehicleType, setVehicleType] = useState<VehicleType>(draft.vehicleTypes[0] ?? 'car')

  const [simResult, setSimResult] = useState<SimulateActionResult | null>(null)
  const [simPending, setSimPending] = useState(false)

  const clientValidation = useMemo(() => {
    const parsed = tariffDraftSchema.safeParse(draft)
    return parsed.success
      ? { ok: true as const, issues: [] as string[] }
      : { ok: false as const, issues: parsed.error.issues.map((i) => t(i.message)) }
  }, [draft, t])

  // WHY: the simulated vehicle must remain one the plan still accepts.
  useEffect(() => {
    if (!draft.vehicleTypes.includes(vehicleType) && draft.vehicleTypes[0]) {
      setVehicleType(draft.vehicleTypes[0])
    }
  }, [draft.vehicleTypes, vehicleType])

  const draftKey = JSON.stringify(draft)
  const runId = useRef(0)

  useEffect(() => {
    const handle = setTimeout(() => {
      const id = ++runId.current
      setSimPending(true)
      simulateTariffAction({ draft, startsAt, endsAt, vehicleType })
        .then((res) => {
          if (id === runId.current) setSimResult(res)
        })
        .catch(() => {
          if (id === runId.current) setSimResult({ ok: false, errorKey: 'editor.simulationError' })
        })
        .finally(() => {
          if (id === runId.current) setSimPending(false)
        })
    }, SIM_DEBOUNCE_MS)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, startsAt, endsAt, vehicleType])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!clientValidation.ok) {
      e.preventDefault()
    }
  }

  function handleDiscard() {
    dispatch({ type: 'reset', draft: JSON.parse(baseline) as TariffDraft })
    setResetCount((n) => n + 1)
  }

  const showReplacementModal = !state.ok && Boolean(state.requiresDefaultReplacement)
  const edited = draftKey !== baseline
  const dirty = mode === 'create' || edited
  const guard = useUnsavedChangesGuard(edited && !pending)
  const showVisibility = mode === 'create' && isPlatformAdmin

  const saveBar = (
    <>
      {state && !state.ok && !state.requiresDefaultReplacement ? (
        <div className="pt-cbody">
          <Notice tone="bad" role="alert">
            {(state.errorKey === 'errors.limitExceeded' ||
              state.errorKey === 'errors.trialExpired') &&
            !isPlatformAdmin ? (
              <span className="pt-cluster">
                <span>{state.detail ?? t(state.errorKey)}</span>
                <UpgradeLink label={t('upgradeCta')} />
              </span>
            ) : (
              (state.detail ?? t(state.errorKey))
            )}
          </Notice>
        </div>
      ) : null}
      <SaveFooter
        dirty={dirty}
        pending={pending}
        disabled={!clientValidation.ok}
        onDiscard={handleDiscard}
        saveLabel={mode === 'create' ? t('editor.createPlan') : t('editor.saveChanges')}
      />
    </>
  )

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      className="pt-split pt-split--end"
    >
      <input type="hidden" name="draft" value={draftKey} />
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      {guard}

      <div className="pt-col">
        {!clientValidation.ok ? (
          <Notice tone="warn" role="status">
            <b>{t('editor.fixBeforeSaving')}</b>
            <ul>
              {Array.from(new Set(clientValidation.issues)).map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </Notice>
        ) : null}

        <PlanMetaFields
          draft={draft}
          onChange={(patch) => dispatch({ type: 'meta', patch })}
          index={1}
        />
        <WindowsEditor
          windows={draft.windows}
          onChange={(windows) => dispatch({ type: 'windows', windows })}
          index={2}
        />
        <TiersEditor
          tiers={draft.tiers}
          onChange={(tiers) => dispatch({ type: 'tiers', tiers })}
          index={3}
        />
        <RateGrid
          tiers={draft.tiers}
          windows={draft.windows}
          rates={draft.rates}
          currency={planCurrency(draft)}
          onChangeRate={(tierKey, windowKey, priceCents) =>
            dispatch({ type: 'rate', tierKey, windowKey, priceCents })
          }
          onChangeCurrency={(currency) => dispatch({ type: 'currency', currency })}
          index={4}
        />
        <CapsEditor
          key={resetCount}
          caps={draft.caps}
          onChange={(caps) => dispatch({ type: 'caps', caps })}
          index={5}
        >
          {showVisibility ? null : saveBar}
        </CapsEditor>

        {showVisibility ? (
          <Card index={6} labelledBy="tariff-visibility-title">
            <CardHead
              titleId="tariff-visibility-title"
              icon={<Building2 size={20} strokeWidth={1.8} />}
              tone="blue"
              title={t('visibility.heading')}
              sub={t('visibility.sub')}
            />
            <div className="pt-cbody pt-form">
              <Field id="tariff-operator-id" label={t('visibility.operatorIdLabel')}>
                <input
                  id="tariff-operator-id"
                  className="pt-input"
                  type="text"
                  value={draft.operatorId ?? ''}
                  onChange={(e) =>
                    dispatch({ type: 'meta', patch: { operatorId: e.target.value || undefined } })
                  }
                />
              </Field>
            </div>
            {saveBar}
          </Card>
        ) : null}
      </div>

      <div className="pt-sticky pt-sticky--fit">
        <QuoteSimulator
          startsAt={startsAt}
          endsAt={endsAt}
          vehicleType={vehicleType}
          vehicleTypes={draft.vehicleTypes}
          result={simResult}
          pending={simPending}
          onChange={(patch) => {
            if (patch.startsAt !== undefined) setStartsAt(patch.startsAt)
            if (patch.endsAt !== undefined) setEndsAt(patch.endsAt)
            if (patch.vehicleType !== undefined) setVehicleType(patch.vehicleType)
          }}
        />
      </div>
      <QuoteTotalBar result={simResult} />

      <DefaultReplacementModal
        open={showReplacementModal}
        candidates={replacementCandidates}
        pending={pending}
        error={!state.ok && newDefaultPlanId ? (state.detail ?? t(state.errorKey)) : null}
        onClose={() => setNewDefaultPlanId(undefined)}
        onConfirm={handleReplacementConfirm}
      />
    </form>
  )
}
