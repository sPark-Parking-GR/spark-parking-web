'use client'

import { Euro } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { formatCents, eurosToCents } from '@/lib/tariff-schema'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { FieldInfo } from './FieldInfo'
import type { TariffRate, TariffTier, TariffWindow } from '@/lib/tariff-api'

interface Props {
  tiers: TariffTier[]
  windows: TariffWindow[]
  rates: TariffRate[]
  currency: string
  onChangeRate: (tierKey: string, windowKey: string, priceCents: number) => void
  onChangeCurrency: (currency: string) => void
  index?: number
}

const CURRENCY_OPTIONS = ['EUR'] as const

export function RateGrid({
  tiers,
  windows,
  rates,
  currency,
  onChangeRate,
  onChangeCurrency,
  index,
}: Props) {
  const t = useTranslations('tariffs')
  const byCell = new Map(rates.map((r) => [`${r.tierKey}::${r.windowKey}`, r]))

  function tierLabel(tier: TariffTier, at: number): string {
    const to = tier.toMinute === null ? '∞' : `${tier.toMinute}`
    return t('rateGrid.tierLabel', { index: at + 1, from: tier.fromMinute, to })
  }

  return (
    <Card index={index} labelledBy="tariff-rates-title">
      <CardHead
        titleId="tariff-rates-title"
        icon={<Euro size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('rateGrid.heading')}
        sub={t('rateGrid.hint')}
      />
      <div className="pt-cbody pt-form">
        <div className="pt-grid2">
          <Field
            id="tariff-currency"
            label={t('rateGrid.currency')}
            info={t('rateGrid.info.currency')}
          >
            <select
              id="tariff-currency"
              className="pt-select"
              value={currency}
              onChange={(e) => onChangeCurrency(e.target.value)}
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      <div className="pt-tblwrap">
        <table className="pt-tbl pt-tbl--grid" aria-labelledby="tariff-rates-title">
          <thead>
            <tr>
              <th scope="col">
                <span className="pt-cluster">
                  {t('rateGrid.tierWindowHeader')}
                  <FieldInfo text={t('rateGrid.info.tierWindowHeader')} pos="right" />
                </span>
              </th>
              {windows.map((w) => (
                <th key={w.key} scope="col">
                  {w.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier, ti) => (
              <tr key={tier.key}>
                <th scope="row">{tierLabel(tier, ti)}</th>
                {windows.map((w) => {
                  const cell = byCell.get(`${tier.key}::${w.key}`)
                  return (
                    <td key={w.key}>
                      <div className="pt-affix pt-affix--pre">
                        <span aria-hidden="true">€</span>
                        <input
                          className="pt-input"
                          type="number"
                          step="0.01"
                          min="0"
                          inputMode="decimal"
                          value={cell ? formatCents(cell.priceCents) : ''}
                          placeholder="—"
                          aria-label={t('rateGrid.cellAria', {
                            tier: tierLabel(tier, ti),
                            window: w.label,
                          })}
                          aria-invalid={cell === undefined ? true : undefined}
                          onChange={(e) =>
                            onChangeRate(tier.key, w.key, eurosToCents(e.target.value))
                          }
                        />
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
