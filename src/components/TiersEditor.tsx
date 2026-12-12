'use client'

import { Layers, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { UNIT_OPTIONS, makeKey } from '@/lib/tariff-schema'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import type { TariffTier } from '@/lib/tariff-api'

interface Props {
  tiers: TariffTier[]
  onChange: (tiers: TariffTier[]) => void
  index?: number
}

// WHY: tiers tile [0,∞) contiguously, so each tier's fromMinute is the previous
// tier's toMinute. We always re-derive fromMinute from the chain on every edit
// and keep exactly one open-ended (toMinute=null) tier as the last entry.
function normalize(tiers: TariffTier[]): TariffTier[] {
  let cursor = 0
  return tiers.map((tier, i) => {
    const isLast = i === tiers.length - 1
    const toMinute = isLast ? null : (tier.toMinute ?? cursor + 60)
    const next: TariffTier = { ...tier, fromMinute: cursor, toMinute }
    if (toMinute !== null) cursor = toMinute
    return next
  })
}

export function TiersEditor({ tiers, onChange, index }: Props) {
  const t = useTranslations('tariffs')

  function update(at: number, patch: Partial<TariffTier>) {
    onChange(normalize(tiers.map((tier, i) => (i === at ? { ...tier, ...patch } : tier))))
  }

  function addTier() {
    const last = tiers[tiers.length - 1]
    const splitAt = (last?.fromMinute ?? 0) + 60
    const updatedLast: TariffTier = last
      ? { ...last, toMinute: splitAt }
      : { key: makeKey(), fromMinute: 0, toMinute: splitAt, unit: 'per_block', blockMinutes: 60 }
    const newOpen: TariffTier = {
      key: makeKey(),
      fromMinute: splitAt,
      toMinute: null,
      unit: 'per_block',
      blockMinutes: 60,
    }
    const head = tiers.slice(0, -1)
    onChange(normalize([...head, updatedLast, newOpen]))
  }

  function removeTier(at: number) {
    if (tiers.length <= 1) return
    onChange(normalize(tiers.filter((_, i) => i !== at)))
  }

  return (
    <Card index={index} labelledBy="tariff-tiers-title">
      <CardHead
        titleId="tariff-tiers-title"
        icon={<Layers size={20} strokeWidth={1.8} />}
        tone="cyan"
        title={t('tiers.heading')}
        sub={t('tiers.hint')}
      />
      <div className="pt-cbody pt-form">
        <div className="pt-repeat">
          {tiers.map((tier, i) => {
            const isLast = i === tiers.length - 1
            const id = `tariff-tier-${tier.key}`
            return (
              <div key={tier.key} className="pt-repeat__row">
                <Field
                  id={`${id}-from`}
                  label={t('tiers.fromMinutes')}
                  info={t('tiers.info.fromMinutes')}
                >
                  <input
                    id={`${id}-from`}
                    className="pt-input"
                    type="number"
                    value={tier.fromMinute}
                    readOnly
                  />
                </Field>

                <Field
                  id={`${id}-to`}
                  label={t('tiers.toMinutes')}
                  info={t('tiers.info.toMinutes')}
                >
                  {isLast ? (
                    <input
                      id={`${id}-to`}
                      className="pt-input"
                      type="text"
                      value={t('tiers.openEnded')}
                      readOnly
                    />
                  ) : (
                    <input
                      id={`${id}-to`}
                      className="pt-input"
                      type="number"
                      min={tier.fromMinute + 1}
                      value={tier.toMinute ?? ''}
                      onChange={(e) => update(i, { toMinute: Number(e.target.value) })}
                    />
                  )}
                </Field>

                <Field id={`${id}-unit`} label={t('tiers.unit')} info={t('tiers.info.unit')}>
                  <select
                    id={`${id}-unit`}
                    className="pt-select"
                    value={tier.unit}
                    onChange={(e) => {
                      const unit = e.target.value as TariffTier['unit']
                      update(i, {
                        unit,
                        blockMinutes: unit === 'per_block' ? (tier.blockMinutes ?? 60) : null,
                      })
                    }}
                  >
                    {UNIT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {t(o.labelKey)}
                      </option>
                    ))}
                  </select>
                </Field>

                {tier.unit === 'per_block' ? (
                  <Field
                    id={`${id}-block`}
                    label={t('tiers.blockMinutes')}
                    info={t('tiers.info.blockMinutes')}
                  >
                    <input
                      id={`${id}-block`}
                      className="pt-input"
                      type="number"
                      min={1}
                      value={tier.blockMinutes ?? ''}
                      onChange={(e) => update(i, { blockMinutes: Number(e.target.value) })}
                    />
                  </Field>
                ) : null}

                <button
                  type="button"
                  className="pt-ibtn pt-ibtn--bad"
                  onClick={() => removeTier(i)}
                  disabled={tiers.length <= 1}
                  aria-label={t('tiers.removeTier')}
                  data-tooltip={t('tiers.removeTier')}
                  data-tooltip-pos="bottom"
                >
                  <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>

        <div>
          <button type="button" className="pt-btn pt-btn--sm" onClick={addTier}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('tiers.addTier')}
          </button>
        </div>
      </div>
    </Card>
  )
}
