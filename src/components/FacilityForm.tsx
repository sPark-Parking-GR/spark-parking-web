'use client'

import { useActionState, useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Building2, Clock, Eye, FileText, MapPin, ParkingSquare } from 'lucide-react'
import { buildFacilityFormSchema, VEHICLE_TYPE_OPTIONS } from '@/lib/facility-schema'
import { isFacilityAmenity } from '@spark/types'
import { AMENITY_GROUPS } from '@/lib/facility-amenities'
import { KIND_OPTIONS } from '@/lib/facility-display'
import { createFacilityAction, updateFacilityAction } from '@/lib/facility-actions'
import type { FacilityActionResult } from '@/lib/facility-actions'
import type {
  AdminFacility,
  FacilityKind,
  FacilityTariffAssignment,
  FacilityTariffPlan,
} from '@/lib/api'
import { FacilityLocationPicker } from '@/components/FacilityLocationPicker'
import { FacilityAddressInput } from '@/components/FacilityAddressInput'
import { VEHICLE_ICON } from '@/components/vehicle-icons'
import { DateTimePicker } from '@/components/pickers/DateTimePicker'
import { FacilityTariffPanel } from '@/components/FacilityTariffPanel'
import { OperatorPicker } from '@/components/OperatorPicker'
import { Card, CardHead } from '@/components/portal/Card'
import { Field, describedBy } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { SaveFooter } from '@/components/portal/SaveFooter'
import { useUnsavedChangesGuard } from '@/components/portal/useUnsavedChangesGuard'
import { SwitchField } from '@/components/portal/SwitchField'
import { useToast } from '@/components/portal/Toast'
import { UpgradeLink } from '@/components/PlanGate'
import type { OperatorSummary } from '@/lib/operator-actions'

interface TariffProps {
  facilityId: string
  assignments: FacilityTariffAssignment[]
  defaultPlan: { id: string; name: string } | null
  tariffPlans: FacilityTariffPlan[]
}

interface Props {
  mode: 'create' | 'edit'
  facility?: AdminFacility
  isPlatformAdmin?: boolean
  tariff?: TariffProps
  operators?: OperatorSummary[]
  /** Where a successful create goes instead of the facilities list (the setup wizard). */
  returnTo?: string
}

interface Values {
  name: string
  address: string
  lat: number | null
  lng: number | null
  totalCapacity: string
  onlineQuota: string
  heightRestrictionCm: string
  amenities: string[]
  cancellationPolicy: string
  operatorId: string
  vehicleTypes: string[]
  is24h: boolean
  openTime: string
  closeTime: string
  kind: FacilityKind
  isActive: boolean
}

const INITIAL_STATE: FacilityActionResult = { ok: true }
const SAVED_FLASH_MS = 1600

function readFacilityFormRaw(form: HTMLFormElement) {
  const fd = new FormData(form)
  return {
    name: fd.get('name'),
    address: fd.get('address'),
    lat: fd.get('lat'),
    lng: fd.get('lng'),
    totalCapacity: fd.get('totalCapacity'),
    onlineQuota: fd.get('onlineQuota'),
    vehicleTypes: fd.getAll('vehicleTypes'),
    heightRestrictionCm: fd.get('heightRestrictionCm') || null,
    amenities: fd.getAll('amenities'),
    cancellationPolicy: fd.get('cancellationPolicy'),
    is24h: fd.get('is24h') === 'true',
    openTime: fd.get('openTime'),
    closeTime: fd.get('closeTime'),
    isActive: fd.get('isActive'),
    operatorId: fd.get('operatorId'),
  }
}

function prefillOpenTime(facility?: AdminFacility): string {
  if (!facility) return '08:00'
  if (facility.openingHours.is24h) return '00:00'
  const schedule = facility.openingHours.schedule
  if (!schedule) return '08:00'
  const first = Object.values(schedule).find(Boolean)
  return first ? first.open : '08:00'
}

function prefillCloseTime(facility?: AdminFacility): string {
  if (!facility) return '20:00'
  if (facility.openingHours.is24h) return '00:00'
  const schedule = facility.openingHours.schedule
  if (!schedule) return '20:00'
  const first = Object.values(schedule).find(Boolean)
  return first ? first.close : '20:00'
}

function initialValues(facility?: AdminFacility): Values {
  return {
    name: facility?.name ?? '',
    address: facility?.address ?? '',
    lat: facility?.lat ?? null,
    lng: facility?.lng ?? null,
    totalCapacity: facility?.totalCapacity != null ? String(facility.totalCapacity) : '',
    onlineQuota: facility?.onlineQuota != null ? String(facility.onlineQuota) : '',
    heightRestrictionCm:
      facility?.heightRestrictionCm != null ? String(facility.heightRestrictionCm) : '',
    amenities: (facility?.amenities ?? []).filter(isFacilityAmenity),
    cancellationPolicy: facility?.cancellationPolicy ?? '',
    operatorId: '',
    vehicleTypes: facility?.vehicleTypes ?? ['car'],
    is24h: facility?.openingHours.is24h ?? false,
    openTime: prefillOpenTime(facility),
    closeTime: prefillCloseTime(facility),
    kind: facility?.kind ?? 'BUSINESS',
    isActive: facility?.isActive ?? false,
  }
}

function parseCoord(value: string): number | null {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function FacilityForm({
  mode,
  facility,
  isPlatformAdmin = false,
  tariff,
  operators,
  returnTo,
}: Props) {
  const t = useTranslations('facilities')
  const router = useRouter()
  const tAmenities = useTranslations('amenities')
  const tOperatorStatus = useTranslations('onboarding')
  const { show } = useToast()
  const [values, setValues] = useState<Values>(() => initialValues(facility))
  const [baseline, setBaseline] = useState<Values>(values)
  const [flash, setFlash] = useState(false)
  const submitted = useRef<Values>(values)
  // Tracks the pending selection, not the saved facility: a platform admin picking a
  // non-Business kind must see the capacity/vehicle/hours sections disappear before
  // submitting, since a catalog-only facility never uses them and the API will default
  // them (uncapped, every vehicle, 24h) rather than require them.
  const isBusiness = values.kind === 'BUSINESS'
  const boundAction =
    mode === 'edit' && facility
      ? updateFacilityAction.bind(null, facility.id, facility.kind)
      : createFacilityAction

  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE)

  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, string>>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const update = (patch: Partial<Values>) => setValues((prev) => ({ ...prev, ...patch }))

  const operatorOptions = (operators ?? []).map((o) => ({
    id: o.id,
    name: o.name,
    subtitle: `${t('form.operatorFacilityCount', { count: o.facilityCount })} · ${tOperatorStatus(`operatorStatus.${o.status.toLowerCase()}`)}`,
  }))

  const edited = JSON.stringify(values) !== JSON.stringify(baseline)
  const dirty = mode === 'create' || edited
  const guard = useUnsavedChangesGuard(edited && !isPending)

  const validate = useCallback(
    (form: HTMLFormElement) => {
      const raw = readFacilityFormRaw(form)
      const result = buildFacilityFormSchema(isBusiness).safeParse(raw)
      if (!result.success) {
        const errors: Partial<Record<string, string>> = {}
        for (const issue of result.error.issues) {
          const key = String(issue.path[0] ?? '')
          if (key && !errors[key]) errors[key] = issue.message
        }
        setFieldErrors(errors)
        return false
      }
      setFieldErrors({})
      return true
    },
    [isBusiness],
  )

  useEffect(() => {
    // Once submission starts, every input gets disabled and drops out of FormData
    // entirely, so a re-run here would read back null for fields that are actually
    // filled in and misreport them as failing Zod's type check.
    if (!attemptedSubmit || !formRef.current || isPending) return
    validate(formRef.current)
  }, [attemptedSubmit, isPending, validate, values])

  useEffect(() => {
    if (mode !== 'edit' || state === INITIAL_STATE || !state.ok) return
    setBaseline(submitted.current)
    show(t('form.changesSaved'))
    setFlash(true)
    const timer = setTimeout(() => setFlash(false), SAVED_FLASH_MS)
    return () => clearTimeout(timer)
  }, [state, mode, show, t])

  const trialExpired =
    state !== INITIAL_STATE && !state.ok && state.errorKey === 'errors.trialExpired'
  useEffect(() => {
    // The create pages swap the form for the plan picker once the trial is over; a refusal at
    // submit means that has just become true, so ask the server for the page again.
    if (trialExpired && mode === 'create') router.refresh()
  }, [trialExpired, mode, router])

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    setAttemptedSubmit(true)
    if (!validate(e.currentTarget)) {
      e.preventDefault()
      return
    }
    submitted.current = values
  }

  function fieldError(name: string): string | undefined {
    const key = fieldErrors[name]
    return key ? t(key) : undefined
  }

  const invalid = (name: string) => (fieldError(name) ? true : undefined)

  const showVisibilitySection = isPlatformAdmin
  const saveError = state !== INITIAL_STATE && !state.ok ? state : null
  const lastSection = showVisibilitySection ? 'visibility' : isBusiness ? 'hours' : 'location'
  let section = 0

  const footer = (
    <SaveFooter
      dirty={dirty}
      pending={isPending}
      justSaved={flash}
      saveLabel={mode === 'create' ? t('form.createFacility') : undefined}
      onDiscard={() => {
        setValues(baseline)
        setFieldErrors({})
        setAttemptedSubmit(false)
      }}
    />
  )

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className="pt-col">
      {guard}
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      {saveError ? (
        <Notice tone="bad" role="alert">
          <span className="pt-cluster">
            <span>{saveError.detail ?? t(saveError.errorKey)}</span>
            {(saveError.errorKey === 'errors.limitExceeded' ||
              saveError.errorKey === 'errors.trialExpired') &&
            !isPlatformAdmin ? (
              <UpgradeLink label={t('upgradeCta')} />
            ) : null}
          </span>
        </Notice>
      ) : null}

      {mode === 'edit' && facility && !isPlatformAdmin ? (
        <input type="hidden" name="kind" value={facility.kind} />
      ) : null}

      {isBusiness && tariff ? (
        <FacilityTariffPanel
          facilityId={tariff.facilityId}
          assignments={tariff.assignments}
          defaultPlan={tariff.defaultPlan}
          tariffPlans={tariff.tariffPlans}
          // Live form state, not the saved facility: a slot the operator is in the middle
          // of removing should stop being offered a plan straight away.
          acceptedVehicleTypes={values.vehicleTypes.map(
            (value) => value.toUpperCase() as 'CAR' | 'MOTORCYCLE' | 'VAN' | 'TRUCK',
          )}
        />
      ) : null}

      <Card index={++section} labelledBy="facility-basics">
        <CardHead
          titleId="facility-basics"
          icon={<Building2 size={20} strokeWidth={1.8} />}
          tone="blue"
          title={t('form.basics')}
          sub={t('form.basicsSub')}
        />
        <div className="pt-cbody pt-form">
          <div className="pt-grid2">
            <Field
              id="facility-name"
              label={t('form.nameLabel')}
              required
              error={fieldError('name')}
            >
              <input
                id="facility-name"
                className="pt-input"
                type="text"
                name="name"
                value={values.name}
                onChange={(e) => update({ name: e.target.value })}
                required
                disabled={isPending}
                aria-invalid={invalid('name')}
                aria-describedby={describedBy('facility-name', { error: fieldError('name') })}
              />
            </Field>
            <Field
              id="facility-address"
              label={t('form.addressLabel')}
              required
              error={fieldError('address')}
            >
              <FacilityAddressInput
                id="facility-address"
                name="address"
                className="pt-input"
                value={values.address}
                onChange={(address) => update({ address })}
                onPlaceSelected={(result) =>
                  update({ address: result.address, lat: result.lat, lng: result.lng })
                }
                required
                disabled={isPending}
                invalid={Boolean(fieldError('address'))}
                describedBy={describedBy('facility-address', { error: fieldError('address') })}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card index={++section} labelledBy="facility-location">
        <CardHead
          titleId="facility-location"
          icon={<MapPin size={20} strokeWidth={1.8} />}
          tone="cyan"
          title={t('form.location')}
          sub={t('form.locationHint')}
        />
        <div className="pt-cbody">
          <div className="pt-grid2">
            <div className="pt-form">
              <Field
                id="facility-lat"
                label={t('form.latitudeLabel')}
                required
                error={fieldError('lat')}
              >
                <input
                  id="facility-lat"
                  className="pt-input"
                  type="number"
                  name="lat"
                  step="any"
                  value={values.lat ?? ''}
                  onChange={(e) => update({ lat: parseCoord(e.target.value) })}
                  required
                  disabled={isPending}
                  aria-invalid={invalid('lat')}
                  aria-describedby={describedBy('facility-lat', { error: fieldError('lat') })}
                />
              </Field>
              <Field
                id="facility-lng"
                label={t('form.longitudeLabel')}
                required
                error={fieldError('lng')}
              >
                <input
                  id="facility-lng"
                  className="pt-input"
                  type="number"
                  name="lng"
                  step="any"
                  value={values.lng ?? ''}
                  onChange={(e) => update({ lng: parseCoord(e.target.value) })}
                  required
                  disabled={isPending}
                  aria-invalid={invalid('lng')}
                  aria-describedby={describedBy('facility-lng', { error: fieldError('lng') })}
                />
              </Field>
              <p className="pt-help">{t('form.mapHint')}</p>
            </div>
            <FacilityLocationPicker
              lat={values.lat}
              lng={values.lng}
              address={values.address}
              onChange={(lat, lng) => update({ lat, lng })}
              onAddressChange={(address) => update({ address })}
            />
          </div>
        </div>
        {lastSection === 'location' ? footer : null}
      </Card>

      {isBusiness ? (
        <Card index={++section} labelledBy="facility-capacity">
          <CardHead
            titleId="facility-capacity"
            icon={<ParkingSquare size={20} strokeWidth={1.8} />}
            tone="violet"
            title={t('form.capacityVehicles')}
            sub={t('form.capacityVehiclesSub')}
          />
          <div className="pt-cbody pt-form">
            <div className="pt-grid2">
              <Field
                id="facility-capacity-total"
                label={t('form.totalCapacityLabel')}
                required
                error={fieldError('totalCapacity')}
              >
                <input
                  id="facility-capacity-total"
                  className="pt-input"
                  type="number"
                  name="totalCapacity"
                  min="1"
                  value={values.totalCapacity}
                  onChange={(e) => update({ totalCapacity: e.target.value })}
                  required
                  disabled={isPending}
                  aria-invalid={invalid('totalCapacity')}
                  aria-describedby={describedBy('facility-capacity-total', {
                    error: fieldError('totalCapacity'),
                  })}
                />
              </Field>
              <Field
                id="facility-capacity-online"
                label={t('form.onlineQuotaLabel')}
                required
                error={fieldError('onlineQuota')}
              >
                <input
                  id="facility-capacity-online"
                  className="pt-input"
                  type="number"
                  name="onlineQuota"
                  min="0"
                  value={values.onlineQuota}
                  onChange={(e) => update({ onlineQuota: e.target.value })}
                  required
                  disabled={isPending}
                  aria-invalid={invalid('onlineQuota')}
                  aria-describedby={describedBy('facility-capacity-online', {
                    error: fieldError('onlineQuota'),
                  })}
                />
              </Field>
            </div>

            <div className="pt-field">
              <span className="pt-label" id="vehicleTypes-label">
                {t('form.vehicleTypesLabel')}
              </span>
              <div
                className="pt-chips"
                role="group"
                aria-labelledby="vehicleTypes-label"
                aria-describedby={fieldError('vehicleTypes') ? 'vehicleTypes-error' : undefined}
              >
                {VEHICLE_TYPE_OPTIONS.map((option) => {
                  const Icon = VEHICLE_ICON[option.value]
                  const active = values.vehicleTypes.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className="pt-chip"
                      aria-pressed={active}
                      disabled={isPending}
                      onClick={() =>
                        update({
                          vehicleTypes: active
                            ? values.vehicleTypes.filter((v) => v !== option.value)
                            : [...values.vehicleTypes, option.value],
                        })
                      }
                    >
                      <Icon size={16} strokeWidth={1.8} aria-hidden="true" /> {t(option.labelKey)}
                    </button>
                  )
                })}
              </div>
              {values.vehicleTypes.map((value) => (
                <input key={value} type="hidden" name="vehicleTypes" value={value} />
              ))}
              {fieldError('vehicleTypes') ? (
                <p className="pt-msg pt-msg--err" id="vehicleTypes-error" role="alert">
                  {fieldError('vehicleTypes')}
                </p>
              ) : null}
            </div>

            <Field id="facility-height" label={t('form.heightRestrictionLabel')}>
              <input
                id="facility-height"
                className="pt-input"
                type="number"
                name="heightRestrictionCm"
                min="1"
                value={values.heightRestrictionCm}
                onChange={(e) => update({ heightRestrictionCm: e.target.value })}
                disabled={isPending}
              />
            </Field>
          </div>
        </Card>
      ) : null}

      {isBusiness ? (
        <Card index={++section} labelledBy="facility-policy">
          <CardHead
            titleId="facility-policy"
            icon={<FileText size={20} strokeWidth={1.8} />}
            tone="amber"
            title={t('form.policyAmenities')}
            sub={t('form.policyAmenitiesSub')}
          />
          <div className="pt-cbody pt-form">
            <div className="pt-field">
              <span className="pt-label" id="amenities-label">
                {t('form.amenitiesLabel')}
              </span>
              <p className="pt-help" id="amenities-hint">
                {t('form.amenitiesHint')}
              </p>
              {AMENITY_GROUPS.map((group) => (
                <div key={group.category} className="pt-field">
                  <span className="pt-label" id={`amenities-${group.category}-label`}>
                    {tAmenities(`categories.${group.category}`)}
                  </span>
                  <div
                    className="pt-chips"
                    role="group"
                    aria-labelledby={`amenities-${group.category}-label`}
                    aria-describedby="amenities-hint"
                  >
                    {group.keys.map((key) => {
                      const active = values.amenities.includes(key)
                      return (
                        <button
                          key={key}
                          type="button"
                          className="pt-chip"
                          aria-pressed={active}
                          disabled={isPending}
                          onClick={() =>
                            update({
                              amenities: active
                                ? values.amenities.filter((v) => v !== key)
                                : [...values.amenities, key],
                            })
                          }
                        >
                          {tAmenities(`items.${key}`)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              {values.amenities.map((value) => (
                <input key={value} type="hidden" name="amenities" value={value} />
              ))}
            </div>
            <Field id="facility-cancellation" label={t('form.cancellationPolicyLabel')}>
              <textarea
                id="facility-cancellation"
                className="pt-input"
                name="cancellationPolicy"
                rows={3}
                value={values.cancellationPolicy}
                onChange={(e) => update({ cancellationPolicy: e.target.value })}
                disabled={isPending}
              />
            </Field>
          </div>
        </Card>
      ) : null}

      {isBusiness ? (
        <Card index={++section} labelledBy="facility-hours-title">
          <CardHead
            titleId="facility-hours-title"
            icon={<Clock size={20} strokeWidth={1.8} />}
            tone="green"
            title={t('form.openingHours')}
            sub={t('form.openingHoursSub')}
          />
          <div className="pt-cbody pt-form">
            <input type="hidden" name="is24h" value={values.is24h ? 'true' : 'false'} />
            <SwitchField
              id="facility-24h"
              label={t('form.open24h')}
              checked={values.is24h}
              onChange={(is24h) => update({ is24h })}
            />
            <div className="pt-grid2">
              <Field id="facility-open" label={t('form.opens')}>
                <DateTimePicker
                  id="facility-open"
                  mode="time"
                  name="openTime"
                  value={values.openTime}
                  onChange={(openTime) => update({ openTime })}
                  disabled={isPending || values.is24h}
                  ariaLabel={t('form.openingTimeAria')}
                />
              </Field>
              <Field id="facility-close" label={t('form.closes')}>
                <DateTimePicker
                  id="facility-close"
                  mode="time"
                  name="closeTime"
                  value={values.closeTime}
                  onChange={(closeTime) => update({ closeTime })}
                  disabled={isPending || values.is24h}
                  ariaLabel={t('form.closingTimeAria')}
                />
              </Field>
            </div>
          </div>
          {lastSection === 'hours' ? footer : null}
        </Card>
      ) : null}

      {showVisibilitySection ? (
        <Card index={++section} labelledBy="facility-visibility">
          <CardHead
            titleId="facility-visibility"
            icon={<Eye size={20} strokeWidth={1.8} />}
            tone="pri"
            title={t('form.visibility')}
            sub={t('form.visibilitySub')}
          />
          <div className="pt-cbody pt-form">
            {mode === 'edit' ? (
              <>
                <SwitchField
                  id="facility-active"
                  label={t('form.activeVisible')}
                  checked={values.isActive}
                  onChange={(isActive) => update({ isActive })}
                />
                {values.isActive ? <input type="hidden" name="isActive" value="true" /> : null}
              </>
            ) : null}

            <div className="pt-grid2">
              <Field id="facility-kind" label={t('form.kindLabel')}>
                <select
                  id="facility-kind"
                  className="pt-select"
                  name="kind"
                  value={values.kind}
                  onChange={(e) => update({ kind: e.target.value as FacilityKind })}
                  disabled={isPending}
                >
                  {KIND_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </Field>

              {mode === 'create' ? (
                <Field
                  id="facility-operator"
                  label={t('form.operatorIdLabel')}
                  error={fieldError('operatorId')}
                  help={t('form.operatorIdHint')}
                >
                  <OperatorPicker
                    id="facility-operator"
                    operators={operatorOptions}
                    value={values.operatorId}
                    onChange={(operatorId) => update({ operatorId })}
                    placeholder={t('form.operatorIdPlaceholder')}
                    noResultsLabel={t('form.operatorNoMatches')}
                    disabled={isPending}
                    invalid={Boolean(fieldError('operatorId'))}
                    describedBy={describedBy('facility-operator', {
                      help: true,
                      error: fieldError('operatorId'),
                    })}
                  />
                  <input type="hidden" name="operatorId" value={values.operatorId} />
                </Field>
              ) : null}
            </div>

            {mode === 'edit' && facility?.kind === 'BUSINESS' && values.kind !== 'BUSINESS' ? (
              <Notice tone="warn" role="alert">
                {t('form.kindLeavingBusinessWarning')}
              </Notice>
            ) : null}
          </div>
          {footer}
        </Card>
      ) : null}
    </form>
  )
}
