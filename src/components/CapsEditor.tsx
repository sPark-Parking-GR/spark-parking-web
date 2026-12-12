'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'
import { Gauge, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { CAP_SCOPE_OPTIONS, makeKey } from '@/lib/tariff-schema'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { NumberStepper } from '@/components/portal/NumberStepper'
import type { TariffCap } from '@/lib/tariff-api'

interface Props {
  caps: TariffCap[]
  onChange: (caps: TariffCap[]) => void
  index?: number
  /** Rendered at the foot of the card, e.g. the editor's save bar. */
  children?: ReactNode
}

export function CapsEditor({ caps, onChange, index, children }: Props) {
  const t = useTranslations('tariffs')
  const format = useDashboardFormatters()
  // Caps carry no identity field; track stable React keys alongside the rows so a
  // removal in the middle doesn't make controlled inputs shift onto the wrong row.
  const [rowIds, setRowIds] = useState<string[]>(() => caps.map(() => makeKey()))

  function update(at: number, patch: Partial<TariffCap>) {
    onChange(caps.map((c, i) => (i === at ? { ...c, ...patch } : c)))
  }

  function addCap() {
    setRowIds((ids) => [...ids, makeKey()])
    onChange([...caps, { windowMinutes: 1440, capCents: 0, scope: 'stay' }])
  }

  function removeCap(at: number) {
    setRowIds((ids) => ids.filter((_, i) => i !== at))
    onChange(caps.filter((_, i) => i !== at))
  }

  return (
    <Card index={index} labelledBy="tariff-caps-title">
      <CardHead
        titleId="tariff-caps-title"
        icon={<Gauge size={20} strokeWidth={1.8} />}
        tone="green"
        title={t('caps.heading')}
        sub={t('caps.hint')}
      />
      <div className="pt-cbody pt-form">
        {caps.length === 0 ? <p className="pt-help">{t('caps.empty')}</p> : null}

        <div className="pt-repeat">
          {caps.map((cap, i) => {
            const id = `tariff-cap-${rowIds[i]}`
            return (
              <div key={rowIds[i]} className="pt-repeat__row">
                <Field
                  id={`${id}-window`}
                  label={t('caps.windowMinutes')}
                  info={t('caps.info.windowMinutes')}
                >
                  <input
                    id={`${id}-window`}
                    className="pt-input"
                    type="number"
                    min={1}
                    value={cap.windowMinutes}
                    onChange={(e) => update(i, { windowMinutes: Number(e.target.value) })}
                  />
                </Field>

                <Field id={`${id}-cap`} label={t('caps.cap')} info={t('caps.info.cap')}>
                  <NumberStepper
                    id={`${id}-cap`}
                    label={t('caps.cap')}
                    value={cap.capCents}
                    onChange={(capCents) => update(i, { capCents })}
                    step={5}
                    min={0}
                    formatValue={(cents) => format.money(cents, 'EUR')}
                  />
                </Field>

                <Field id={`${id}-scope`} label={t('caps.scope')} info={t('caps.info.scope')}>
                  <select
                    id={`${id}-scope`}
                    className="pt-select"
                    value={cap.scope}
                    onChange={(e) => update(i, { scope: e.target.value as TariffCap['scope'] })}
                  >
                    {CAP_SCOPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {t(o.labelKey)}
                      </option>
                    ))}
                  </select>
                </Field>

                <button
                  type="button"
                  className="pt-ibtn pt-ibtn--bad"
                  onClick={() => removeCap(i)}
                  aria-label={t('caps.removeCap')}
                  data-tooltip={t('caps.removeCap')}
                  data-tooltip-pos="bottom"
                >
                  <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>

        <div>
          <button type="button" className="pt-btn pt-btn--sm" onClick={addCap}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('caps.addCap')}
          </button>
        </div>
      </div>
      {children}
    </Card>
  )
}
