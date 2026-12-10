'use client'

import { Calculator, ListTree } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DateTimePicker } from '@/components/pickers/DateTimePicker'
import { Popover } from '@/components/pickers/Popover'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import type { SimulateActionResult } from '@/lib/tariff-actions'
import type { VehicleType } from '@spark/types'

type Quote = Extract<SimulateActionResult, { ok: true }>['quote']

/** How long the pointer may be between the button and the panel before a hover-opened panel closes. */
const HOVER_GRACE_MS = 160

interface Props {
  startsAt: string
  endsAt: string
  vehicleType: VehicleType
  vehicleTypes: VehicleType[]
  result: SimulateActionResult | null
  pending: boolean
  onChange: (patch: { startsAt?: string; endsAt?: string; vehicleType?: VehicleType }) => void
}

/** A stay's dates and vehicle in, its total out; the arithmetic waits behind the breakdown button. */
export function QuoteSimulator({
  startsAt,
  endsAt,
  vehicleType,
  vehicleTypes,
  result,
  pending,
  onChange,
}: Props) {
  const t = useTranslations('tariffs')
  const format = useDashboardFormatters()
  const options = vehicleTypes.length > 0 ? vehicleTypes : (['car'] as VehicleType[])

  return (
    <Card as="aside" labelledBy="tariff-simulator-title" busy={pending} className="pt-card--fit">
      <CardHead
        flat
        titleId="tariff-simulator-title"
        icon={<Calculator size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('simulator.heading')}
        info={t('simulator.sub')}
        actions={
          pending ? (
            <StatusPill tone="neutral" size="sm">
              {t('simulator.updating')}
            </StatusPill>
          ) : null
        }
      />
      <div className="pt-cbody pt-form">
        <Field
          id="tariff-sim-start"
          label={t('simulator.startsAt')}
          info={t('simulator.info.startsAt')}
        >
          <DateTimePicker
            id="tariff-sim-start"
            mode="datetime"
            value={startsAt}
            onChange={(v) => onChange({ startsAt: v })}
            ariaLabel={t('simulator.startAria')}
          />
        </Field>
        <Field id="tariff-sim-end" label={t('simulator.endsAt')} info={t('simulator.info.endsAt')}>
          <DateTimePicker
            id="tariff-sim-end"
            mode="datetime"
            value={endsAt}
            onChange={(v) => onChange({ endsAt: v })}
            ariaLabel={t('simulator.endAria')}
          />
        </Field>
        <Field
          id="tariff-sim-vehicle"
          label={t('simulator.vehicleType')}
          info={t('simulator.info.vehicleType')}
        >
          <select
            id="tariff-sim-vehicle"
            className="pt-select"
            value={vehicleType}
            onChange={(e) => onChange({ vehicleType: e.target.value as VehicleType })}
          >
            {options.map((v) => (
              <option key={v} value={v}>
                {t(`vehicleTypes.${v}`)}
              </option>
            ))}
          </select>
        </Field>
        {result === null ? (
          <p className="pt-help">{t('simulator.emptyHint')}</p>
        ) : result.ok ? null : (
          <Notice tone="warn" role="status">
            {result.detail ?? t(result.errorKey)}
          </Notice>
        )}
      </div>
      {result?.ok ? (
        <div className="pt-cfoot pt-cfoot--sum">
          <dl className="pt-sum">
            <div className="pt-sum__total">
              <dt>{t('simulator.total')}</dt>
              <dd>{format.money(result.quote.totalCents, result.quote.currency)}</dd>
            </div>
          </dl>
          <QuoteBreakdown quote={result.quote} />
        </div>
      ) : null}
    </Card>
  )
}

/**
 * The breakdown behind a button that opens on click or on hover. Clicked, it stays until a
 * click, focus or Escape lands outside it. Hovered, it stays while the pointer is over the
 * button or the panel (so its text can be selected and copied) and closes once it leaves both.
 */
function QuoteBreakdown({ quote }: { quote: Quote }) {
  const t = useTranslations('tariffs')
  const format = useDashboardFormatters()
  const anchorRef = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState<'closed' | 'hover' | 'pinned'>('closed')
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelLeave = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current)
    leaveTimer.current = null
  }
  const close = useCallback(() => {
    cancelLeave()
    setMode('closed')
  }, [])
  useEffect(() => cancelLeave, [])

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    cancelLeave()
    setMode((m) => (m === 'closed' ? 'hover' : m))
  }
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    cancelLeave()
    leaveTimer.current = setTimeout(
      () => setMode((m) => (m === 'hover' ? 'closed' : m)),
      HOVER_GRACE_MS,
    )
  }

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className="pt-btn pt-btn--sm pt-btn--quiet pt-quote__more"
        aria-haspopup="dialog"
        aria-expanded={mode !== 'closed'}
        onClick={() => setMode((m) => (m === 'pinned' ? 'closed' : 'pinned'))}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
      >
        <ListTree size={15} strokeWidth={1.8} aria-hidden="true" />
        {t('simulator.breakdown')}
      </button>
      <Popover
        open={mode !== 'closed'}
        anchorRef={anchorRef}
        onClose={close}
        label={t('simulator.breakdownLabel')}
        className="pt-quote__pop"
        closeOnFocusOut
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
      >
        <dl className="pt-sum">
          <div>
            <dt>{t('simulator.duration')}</dt>
            <dd>{quote.durationMinutes}m</dd>
          </div>
          <div>
            <dt>{t('simulator.billable')}</dt>
            <dd>{quote.billableMinutes}m</dd>
          </div>
        </dl>
        <div className="pt-tblwrap">
          <table className="pt-tbl">
            <thead>
              <tr>
                <th scope="col">{t('simulator.itemHeader')}</th>
                <th scope="col" className="pt-r">
                  {t('simulator.durHeader')}
                </th>
                <th scope="col" className="pt-r">
                  {t('simulator.unitHeader')}
                </th>
                <th scope="col" className="pt-r">
                  {t('simulator.qtyHeader')}
                </th>
                <th scope="col" className="pt-r">
                  {t('simulator.subtotalHeader')}
                </th>
              </tr>
            </thead>
            <tbody>
              {quote.lineItems.map((li, i) => (
                <tr key={i}>
                  <td>{li.label}</td>
                  <td className="pt-r pt-num">{li.durationMinutes}m</td>
                  <td className="pt-r pt-num">{format.money(li.unitPriceCents, quote.currency)}</td>
                  <td className="pt-r pt-num">{li.quantity}</td>
                  <td className="pt-r pt-num">{format.money(li.subtotalCents, quote.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Popover>
    </>
  )
}
