'use client'

import { Tags } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { VEHICLE_TYPE_OPTIONS } from '@/lib/tariff-schema'
import { DEFAULT_TIME_ZONE, timeZoneOptions } from '@/lib/time-zones'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { NumberStepper } from '@/components/portal/NumberStepper'
import { SearchSelect } from '@/components/portal/SearchSelect'
import { SwitchField } from '@/components/portal/SwitchField'
import { FieldInfo } from './FieldInfo'
import { MultiSelectControl } from './MultiSelectControl'
import { VEHICLE_ICON } from './vehicle-icons'
import { DateTimePicker } from './pickers/DateTimePicker'
import type { TariffDraft } from '@/lib/tariff-api'
import type { VehicleType } from '@spark/types'

interface Props {
  draft: TariffDraft
  onChange: (patch: Partial<TariffDraft>) => void
  index?: number
}

// WHY: datetime-local inputs want 'YYYY-MM-DDTHH:MM'; the draft stores full ISO
// (or null), so trim/expand at the boundary only.
function isoToLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function localInputToIso(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

export function PlanMetaFields({ draft, onChange, index }: Props) {
  const t = useTranslations('tariffs')
  const zoneOptions = useMemo(() => timeZoneOptions(draft.timezone), [draft.timezone])
  const vehicleOptions = VEHICLE_TYPE_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey),
    icon: VEHICLE_ICON[o.value],
  }))

  return (
    <Card index={index} labelledBy="tariff-meta-title">
      <CardHead
        titleId="tariff-meta-title"
        icon={<Tags size={20} strokeWidth={1.8} />}
        tone="violet"
        title={t('meta.heading')}
        sub={t('meta.sub')}
      />
      <div className="pt-cbody pt-form">
        <div className="pt-grid2">
          <Field id="tariff-name" label={t('meta.planName')} info={t('meta.info.planName')}>
            <input
              id="tariff-name"
              className="pt-input"
              type="text"
              value={draft.name}
              onChange={(e) => onChange({ name: e.target.value })}
            />
          </Field>
          <Field id="tariff-timezone" label={t('meta.timezone')} info={t('meta.info.timezone')}>
            <SearchSelect
              id="tariff-timezone"
              options={zoneOptions}
              value={draft.timezone || DEFAULT_TIME_ZONE}
              onChange={(timezone) => onChange({ timezone })}
              placeholder={t('meta.timezoneSearch')}
              noResultsLabel={t('meta.timezoneNoResults')}
            />
          </Field>
        </div>

        <div className="pt-grid2">
          <Field
            id="tariff-grace"
            label={t('meta.graceMinutes')}
            info={t('meta.info.graceMinutes')}
          >
            <NumberStepper
              id="tariff-grace"
              label={t('meta.graceMinutes')}
              value={draft.graceMinutes}
              onChange={(graceMinutes) => onChange({ graceMinutes })}
              step={5}
              min={0}
            />
          </Field>
          <Field
            id="tariff-increment"
            label={t('meta.incrementMinutes')}
            info={t('meta.info.incrementMinutes')}
          >
            <NumberStepper
              id="tariff-increment"
              label={t('meta.incrementMinutes')}
              value={draft.incrementMinutes}
              onChange={(incrementMinutes) => onChange({ incrementMinutes })}
              step={5}
              min={1}
            />
          </Field>
        </div>

        <div className="pt-grid2">
          <Field id="tariff-valid-from" label={t('meta.validFrom')} info={t('meta.info.validFrom')}>
            <DateTimePicker
              id="tariff-valid-from"
              mode="datetime"
              value={isoToLocalInput(draft.validFrom)}
              onChange={(v) => onChange({ validFrom: localInputToIso(v) })}
              placeholder={t('meta.anyTime')}
              ariaLabel={t('meta.validFrom')}
            />
          </Field>
          <Field id="tariff-valid-to" label={t('meta.validTo')} info={t('meta.info.validTo')}>
            <DateTimePicker
              id="tariff-valid-to"
              mode="datetime"
              value={isoToLocalInput(draft.validTo)}
              onChange={(v) => onChange({ validTo: localInputToIso(v) })}
              placeholder={t('meta.anyTime')}
              ariaLabel={t('meta.validTo')}
            />
          </Field>
        </div>

        <div className="pt-field">
          <span className="pt-label" id="tariff-vehicles-label">
            {t('meta.vehicleTypesLabel')}
            <FieldInfo text={t('meta.info.vehicleTypesLabel')} />
          </span>
          <MultiSelectControl
            options={vehicleOptions}
            value={draft.vehicleTypes}
            labelledBy="tariff-vehicles-label"
            onChange={(next) => {
              const vehicleTypes = next as VehicleType[]
              onChange(
                vehicleTypes.length > 0 ? { vehicleTypes, isDefault: false } : { vehicleTypes },
              )
            }}
          />
        </div>

        <div className="pt-stack">
          <SwitchField
            id="tariff-active"
            label={t('meta.active')}
            info={t('meta.info.active')}
            checked={draft.isActive}
            onChange={(isActive) => onChange({ isActive })}
          />
          <SwitchField
            id="tariff-default"
            label={t('meta.defaultPlan')}
            info={t('meta.info.defaultPlan')}
            help={draft.vehicleTypes.length > 0 ? t('meta.defaultHint') : undefined}
            checked={draft.isDefault}
            onChange={(isDefault) =>
              onChange(isDefault ? { isDefault, vehicleTypes: [] } : { isDefault })
            }
          />
        </div>
      </div>
    </Card>
  )
}
