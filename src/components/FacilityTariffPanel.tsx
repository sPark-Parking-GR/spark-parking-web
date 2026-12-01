'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Banknote } from 'lucide-react'
import { AssignTariffModal } from './AssignTariffModal'
import { Card, CardHead, IconTile } from './portal/Card'
import { Notice } from './portal/Notice'
import { VEHICLE_ICON } from './vehicle-icons'
import { bulkFacilityAction } from '@/lib/facility-actions'
import type { AssignTariffInput, FacilityTariffAssignment, FacilityTariffPlan } from '@/lib/api'
import type { VehicleType } from '@spark/types'

interface Props {
  facilityId: string
  assignments: FacilityTariffAssignment[]
  defaultPlan: { id: string; name: string } | null
  tariffPlans: FacilityTariffPlan[]
  acceptedVehicleTypes: FacilityTariffAssignment['vehicleType'][]
}

export function FacilityTariffPanel({
  facilityId,
  assignments,
  defaultPlan,
  tariffPlans,
  acceptedVehicleTypes,
}: Props) {
  const t = useTranslations('facilities')
  const router = useRouter()

  const ROWS: { vehicleType: FacilityTariffAssignment['vehicleType']; label: string }[] = [
    { vehicleType: 'CAR', label: t('vehicleTypes.car') },
    { vehicleType: 'MOTORCYCLE', label: t('vehicleTypes.motorcycle') },
    { vehicleType: 'VAN', label: t('vehicleTypes.van') },
    { vehicleType: 'TRUCK', label: t('vehicleTypes.truck') },
  ]
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const submit = (rows: AssignTariffInput[]) => {
    if (rows.length === 0) {
      setOpen(false)
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await bulkFacilityAction('assignTariff', [facilityId], rows)
      if (!res.ok) {
        setError(res.detail ?? t(res.errorKey))
        return
      }
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <Card index={0} labelledBy="facility-tariff">
      <CardHead
        titleId="facility-tariff"
        icon={<Banknote size={20} strokeWidth={1.8} />}
        tone="violet"
        title={t('tariff.heading')}
        sub={t('tariff.sub')}
        actions={
          <button type="button" className="pt-btn pt-btn--sm" onClick={() => setOpen(true)}>
            {t('tariff.changePlans')}
          </button>
        }
      />

      {error ? (
        <div className="pt-cbody">
          <Notice tone="bad" role="alert">
            {error}
          </Notice>
        </div>
      ) : null}

      <ul className="pt-list">
        {ROWS.map((row) => {
          const assignment = assignments.find((a) => a.vehicleType === row.vehicleType)
          const hasPlan = Boolean(
            assignment && assignment.source !== 'none' && assignment.tariffPlanId,
          )
          const Icon = VEHICLE_ICON[row.vehicleType.toLowerCase() as VehicleType]
          return (
            <li key={row.vehicleType}>
              <IconTile tone={hasPlan ? 'good' : 'neutral'} size="sm">
                <Icon size={18} strokeWidth={1.8} />
              </IconTile>
              <div className="pt-list__main">
                <span className="pt-list__title">{row.label}</span>
                <span className="pt-list__sub">
                  {hasPlan ? assignment?.tariffPlanName : t('tariff.noPlan')}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <AssignTariffModal
        open={open}
        onClose={() => setOpen(false)}
        title={t('tariff.assignPlansTitle')}
        description={t('tariff.assignPlansDescription')}
        plans={tariffPlans}
        initialAssignments={assignments}
        defaultPlan={defaultPlan}
        acceptedVehicleTypes={acceptedVehicleTypes}
        pending={pending}
        error={null}
        onSubmit={submit}
      />
    </Card>
  )
}
