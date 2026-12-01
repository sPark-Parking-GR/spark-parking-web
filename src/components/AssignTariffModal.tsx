'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { FieldInfo } from './FieldInfo'
import { Modal } from './Modal'
import { IconTile } from './portal/Card'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { Spinner } from './Spinner'
import { VEHICLE_ICON } from './vehicle-icons'
import type {
  AssignTariffInput,
  FacilityTariffAssignment,
  FacilityTariffPlan,
  FacilityVehicleType,
} from '@/lib/api'
import type { VehicleType } from '@spark/types'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  description: string
  plans: FacilityTariffPlan[]
  initialAssignments: FacilityTariffAssignment[] | null
  defaultPlan?: { id: string; name: string } | null
  // The vehicle types this facility actually accepts. Offering a plan slot for a lorry at a
  // car-only garage invites an assignment that can never price a real booking; omitted
  // (platform bulk assignment across a mixed selection) it falls back to all four.
  acceptedVehicleTypes?: FacilityVehicleType[]
  pending: boolean
  error: string | null
  onSubmit: (assignments: AssignTariffInput[]) => void
}

const NO_CHANGE = '__no_change__'
const NO_PLAN = '__no_plan__'

const VEHICLE_TYPES: FacilityVehicleType[] = ['CAR', 'MOTORCYCLE', 'VAN', 'TRUCK']

function rowsFor(
  t: ReturnType<typeof useTranslations>,
): { vehicleType: FacilityVehicleType; label: string }[] {
  return [
    { vehicleType: 'CAR', label: t('vehicleTypes.car') },
    { vehicleType: 'MOTORCYCLE', label: t('vehicleTypes.motorcycle') },
    { vehicleType: 'VAN', label: t('vehicleTypes.van') },
    { vehicleType: 'TRUCK', label: t('vehicleTypes.truck') },
  ]
}

function feasiblePlans(
  plans: FacilityTariffPlan[],
  vehicleType: FacilityVehicleType,
): FacilityTariffPlan[] {
  // Plan.vehicleTypes comes from the tariff-plan wire contract (lowercase, e.g. "car"),
  // while facility-assignment vehicle types are uppercase ("CAR") — normalize to compare.
  return plans.filter(
    (p) =>
      p.vehicleTypes.length === 0 || p.vehicleTypes.some((v) => v.toUpperCase() === vehicleType),
  )
}

function initialSelection(
  assignments: FacilityTariffAssignment[] | null,
  plans: FacilityTariffPlan[],
): Record<string, string> {
  const selection: Record<string, string> = {}
  for (const vehicleType of VEHICLE_TYPES) {
    if (!assignments) {
      selection[vehicleType] = NO_CHANGE
      continue
    }
    const current = assignments.find((a) => a.vehicleType === vehicleType)
    if (current && current.source === 'explicit' && current.tariffPlanId) {
      selection[vehicleType] = current.tariffPlanId
      continue
    }
    const feasible = feasiblePlans(plans, vehicleType)
    selection[vehicleType] = feasible.length === 1 ? (feasible[0]?.id ?? NO_PLAN) : NO_PLAN
  }
  return selection
}

export function AssignTariffModal({
  open,
  onClose,
  title,
  description,
  plans,
  initialAssignments,
  defaultPlan,
  acceptedVehicleTypes,
  pending,
  error,
  onSubmit,
}: Props) {
  const t = useTranslations('facilities')
  const allRows = rowsFor(t)
  const ROWS =
    acceptedVehicleTypes && acceptedVehicleTypes.length > 0
      ? allRows.filter((row) => acceptedVehicleTypes.includes(row.vehicleType))
      : allRows
  const isBulk = initialAssignments === null

  const [selection, setSelection] = useState<Record<string, string>>(() =>
    initialSelection(initialAssignments, plans),
  )

  useEffect(() => {
    if (open) setSelection(initialSelection(initialAssignments, plans))
  }, [open, initialAssignments, plans])

  const handleSubmit = () => {
    const assignments: AssignTariffInput[] = []
    for (const vehicleType of VEHICLE_TYPES) {
      const value = selection[vehicleType] ?? NO_CHANGE
      const initial = initialAssignments
        ? (() => {
            const current = initialAssignments.find((a) => a.vehicleType === vehicleType)
            return current && current.source === 'explicit' && current.tariffPlanId
              ? current.tariffPlanId
              : NO_PLAN
          })()
        : NO_CHANGE

      if (initialAssignments) {
        if (value === initial) continue
      } else if (value === NO_CHANGE) {
        continue
      }

      assignments.push({
        vehicleType,
        tariffPlanId: value === NO_PLAN ? null : value,
      })
    }
    onSubmit(assignments)
  }

  const helpText = isBulk ? t('assignModal.helpTextBulk') : t('assignModal.helpTextSingle')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      wide
      titleAccessory={<FieldInfo text={helpText} pos="bottom" />}
    >
      <p className="pt-modal__text">{description}</p>

      <div className="pt-stack">
        {error ? (
          <Notice tone="bad" role="alert">
            {error}
          </Notice>
        ) : null}

        <ul className="pt-list">
          {ROWS.map((row) => {
            const options = feasiblePlans(plans, row.vehicleType)
            const value = selection[row.vehicleType] ?? NO_CHANGE
            const hasPlan = value !== NO_CHANGE && value !== NO_PLAN
            const Icon = VEHICLE_ICON[row.vehicleType.toLowerCase() as VehicleType]
            const selectId = `assign-${row.vehicleType}`
            return (
              <li key={row.vehicleType}>
                <IconTile tone={hasPlan ? 'good' : 'neutral'} size="sm">
                  <Icon size={18} strokeWidth={1.8} />
                </IconTile>
                <Field id={selectId} label={row.label} className="pt-grow">
                  <select
                    id={selectId}
                    className="pt-select"
                    value={value}
                    onChange={(e) =>
                      setSelection((prev) => ({ ...prev, [row.vehicleType]: e.target.value }))
                    }
                    disabled={pending}
                  >
                    {isBulk ? <option value={NO_CHANGE}>{t('assignModal.noChange')}</option> : null}
                    <option value={NO_PLAN}>{t('tariff.noPlan')}</option>
                    {options.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </li>
            )
          })}
        </ul>

        {isBulk ? (
          <p className="pt-help">{t('assignModal.bulkFallbackHint')}</p>
        ) : (
          <p className="pt-help">
            {t('assignModal.allOtherVehicleTypes')}:{' '}
            {defaultPlan ? (
              <Link href={`/dashboard/tariffs/${defaultPlan.id}`} className="pt-tlink">
                {defaultPlan.name}
              </Link>
            ) : (
              t('assignModal.noDefaultSet')
            )}
          </p>
        )}
      </div>

      <div className="pt-modal__foot">
        <button type="button" className="pt-btn" onClick={onClose} disabled={pending}>
          {t('actions.cancel')}
        </button>
        <button
          type="button"
          className="pt-btn pt-btn--pri"
          disabled={pending}
          aria-busy={pending ? true : undefined}
          onClick={handleSubmit}
        >
          {pending ? (
            <>
              <Spinner size={15} />
              {t('form.saving')}
            </>
          ) : (
            t('assignModal.assign')
          )}
        </button>
      </div>
    </Modal>
  )
}
