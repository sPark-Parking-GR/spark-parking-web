'use client'

import { Calculator } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DateTimePicker } from '@/components/pickers/DateTimePicker'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import type { SimulateActionResult } from '@/lib/tariff-actions'
import type { VehicleType } from '@spark/types'

const TOTAL_ID = 'tariff-sim-total'

interface Props {
  startsAt: string
  endsAt: string
  vehicleType: VehicleType
  vehicleTypes: VehicleType[]
  result: SimulateActionResult | null
  pending: boolean
  onChange: (patch: { startsAt?: string; endsAt?: string; vehicleType?: VehicleType }) => void
}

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
        sub={t('simulator.sub')}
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
        ) : result.ok ? (
          <>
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
                  {result.quote.lineItems.map((li, i) => (
                    <tr key={i}>
                      <td>{li.label}</td>
                      <td className="pt-r pt-num">{li.durationMinutes}m</td>
                      <td className="pt-r pt-num">
                        {format.money(li.unitPriceCents, result.quote.currency)}
                      </td>
                      <td className="pt-r pt-num">{li.quantity}</td>
                      <td className="pt-r pt-num">
                        {format.money(li.subtotalCents, result.quote.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="pt-sum">
              <div>
                <dt>{t('simulator.duration')}</dt>
                <dd>{result.quote.durationMinutes}m</dd>
              </div>
              <div>
                <dt>{t('simulator.billable')}</dt>
                <dd>{result.quote.billableMinutes}m</dd>
              </div>
            </dl>
          </>
        ) : (
          <Notice tone="warn" role="status">
            {result.detail ?? t(result.errorKey)}
          </Notice>
        )}
      </div>
      {result?.ok ? (
        <dl id={TOTAL_ID} className="pt-sum pt-cfoot pt-cfoot--sum">
          <QuoteTotal result={result} />
        </dl>
      ) : null}
    </Card>
  )
}

/** The quote's total as a summary row; the card's foot on wide screens, a bar on narrow ones. */
function QuoteTotal({ result }: { result: Extract<SimulateActionResult, { ok: true }> }) {
  const t = useTranslations('tariffs')
  const format = useDashboardFormatters()
  return (
    <div className="pt-sum__total">
      <dt>{t('simulator.total')}</dt>
      <dd>{format.money(result.quote.totalCents, result.quote.currency)}</dd>
    </div>
  )
}

/**
 * The total pinned to the bottom of the screen whenever the simulator's own total is out of view:
 * before the side panel has scrolled up to stick, or below the whole editor on a narrow screen.
 */
export function QuoteTotalBar({ result }: { result: SimulateActionResult | null }) {
  const [footVisible, setFootVisible] = useState(true)
  const ok = result?.ok === true

  useEffect(() => {
    const foot = document.getElementById(TOTAL_ID)
    if (!foot || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) =>
      setFootVisible(entry?.isIntersecting ?? true),
    )
    observer.observe(foot)
    return () => observer.disconnect()
  }, [ok])

  if (!result?.ok) return null
  return (
    <dl className="pt-sum pt-totalbar" hidden={footVisible} aria-hidden="true">
      <QuoteTotal result={result} />
    </dl>
  )
}
