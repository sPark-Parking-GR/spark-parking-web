'use client'

import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  DAY_BITS,
  WEEKDAY_KEYS,
  ALL_DAYS_MASK,
  minutesToHHMM,
  hhmmToMinutes,
  makeKey,
} from '@/lib/tariff-schema'
import { DateTimePicker } from '@/components/pickers/DateTimePicker'
import { Card, CardHead } from '@/components/portal/Card'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { FieldInfo } from './FieldInfo'
import type { TariffWindow } from '@/lib/tariff-api'

interface Props {
  windows: TariffWindow[]
  onChange: (windows: TariffWindow[]) => void
  index?: number
}

// WHY: mirrors the API validator (schedule-validation.ts). A day is valid only
// when its windows tile [0,1440) exactly — contiguous from 0, no gap, no overlap.
// Overlap (start < cursor) is rejected just like a gap (start > cursor).
function dayIsCovered(windows: TariffWindow[], bit: number): boolean {
  const segments: Array<[number, number]> = []
  for (const w of windows) {
    if ((w.dayMask & bit) === 0) continue
    if (w.endMinute > w.startMinute) {
      segments.push([w.startMinute, w.endMinute])
    } else {
      segments.push([w.startMinute, 1440])
      if (w.endMinute > 0) segments.push([0, w.endMinute])
    }
  }
  if (segments.length === 0) return false
  segments.sort((a, b) => a[0] - b[0])
  let cursor = 0
  for (const [start, end] of segments) {
    if (start !== cursor) return false
    cursor = end
  }
  return cursor === 1440
}

export function WindowsEditor({ windows, onChange, index }: Props) {
  const t = useTranslations('tariffs')

  function update(at: number, patch: Partial<TariffWindow>) {
    onChange(windows.map((w, i) => (i === at ? { ...w, ...patch } : w)))
  }

  function toggleDay(at: number, bit: number) {
    const current = windows[at]
    if (!current) return
    const nextMask =
      (current.dayMask & bit) === bit ? current.dayMask & ~bit : current.dayMask | bit
    update(at, { dayMask: nextMask })
  }

  function addWindow() {
    onChange([
      ...windows,
      {
        key: makeKey(),
        label: t('new.defaultWindowLabel'),
        dayMask: ALL_DAYS_MASK,
        startMinute: 0,
        endMinute: 1440,
      },
    ])
  }

  function removeWindow(at: number) {
    onChange(windows.filter((_, i) => i !== at))
  }

  const uncoveredDays = WEEKDAY_KEYS.map((_, i) => i)
    .filter((i) => {
      const bit = DAY_BITS[i] ?? 0
      const usedByAny = windows.some((w) => (w.dayMask & bit) !== 0)
      return usedByAny && !dayIsCovered(windows, bit)
    })
    .map((i) => t(`windows.weekday.${WEEKDAY_KEYS[i]}`))

  return (
    <Card index={index} labelledBy="tariff-windows-title">
      <CardHead
        titleId="tariff-windows-title"
        icon={<CalendarClock size={20} strokeWidth={1.8} />}
        tone="blue"
        title={t('windows.heading')}
        sub={t('windows.hint')}
      />
      <div className="pt-cbody pt-form">
        <div className="pt-repeat">
          {windows.map((win, i) => (
            <div key={win.key} className="pt-repeat__row">
              <Field
                id={`tariff-window-${win.key}-label`}
                label={t('windows.label')}
                info={t('windows.info.label')}
                className="pt-field--wide"
              >
                <input
                  id={`tariff-window-${win.key}-label`}
                  className="pt-input"
                  type="text"
                  value={win.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                />
              </Field>

              <div className="pt-field pt-field--wide">
                <span className="pt-label" id={`tariff-window-${win.key}-days`}>
                  {t('windows.days')}
                  <FieldInfo text={t('windows.info.days')} />
                </span>
                <div
                  className="pt-chips"
                  role="group"
                  aria-labelledby={`tariff-window-${win.key}-days`}
                >
                  {WEEKDAY_KEYS.map((dayKey, di) => {
                    const bit = DAY_BITS[di] ?? 0
                    const active = (win.dayMask & bit) === bit
                    return (
                      <button
                        key={dayKey}
                        type="button"
                        className="pt-chip"
                        onClick={() => toggleDay(i, bit)}
                        aria-pressed={active}
                      >
                        {t(`windows.weekday.${dayKey}`)}
                      </button>
                    )
                  })}
                </div>
              </div>

              <Field
                id={`tariff-window-${win.key}-start`}
                label={t('windows.start')}
                info={t('windows.info.start')}
              >
                <DateTimePicker
                  id={`tariff-window-${win.key}-start`}
                  mode="time"
                  value={minutesToHHMM(win.startMinute)}
                  onChange={(v) => update(i, { startMinute: hhmmToMinutes(v) })}
                  ariaLabel={t('windows.startAria')}
                />
              </Field>

              <Field
                id={`tariff-window-${win.key}-end`}
                label={t('windows.end')}
                info={t('windows.info.end')}
              >
                <DateTimePicker
                  id={`tariff-window-${win.key}-end`}
                  mode="time"
                  value={minutesToHHMM(win.endMinute)}
                  onChange={(v) => update(i, { endMinute: hhmmToMinutes(v) })}
                  ariaLabel={t('windows.endAria')}
                />
              </Field>

              <button
                type="button"
                className="pt-ibtn pt-ibtn--bad"
                onClick={() => removeWindow(i)}
                disabled={windows.length <= 1}
                aria-label={t('windows.removeWindow')}
                data-tooltip={t('windows.removeWindow')}
                data-tooltip-pos="bottom"
              >
                <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        {uncoveredDays.length > 0 ? (
          <Notice tone="warn" role="status">
            {t('windows.uncoveredWarning', { days: uncoveredDays.join(', ') })}
          </Notice>
        ) : null}

        <div>
          <button type="button" className="pt-btn pt-btn--sm" onClick={addWindow}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            {t('windows.addWindow')}
          </button>
        </div>
      </div>
    </Card>
  )
}
