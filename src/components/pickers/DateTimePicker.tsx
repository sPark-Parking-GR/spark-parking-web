'use client'

import { useRef, useState } from 'react'
import { CalendarDays, Clock } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Popover } from './Popover'
import { Calendar } from './Calendar'
import { TimeColumns } from './TimeColumns'
import {
  formatHHMM,
  parseDateOnly,
  parseHHMM,
  parseLocalInput,
  toDateOnly,
  toLocalInput,
} from '@/lib/datetime'
import { intlLocale } from '@/lib/dashboard-format'

type Mode = 'date' | 'time' | 'datetime'

interface Props {
  mode: Mode
  value: string
  onChange: (value: string) => void
  id?: string
  name?: string
  disabled?: boolean
  ariaLabel?: string
  placeholder?: string
}

function defaultBase(): Date {
  const d = new Date()
  d.setHours(8, 0, 0, 0)
  return d
}

function currentDate(mode: Mode, value: string): Date | null {
  if (mode === 'time') {
    const parsed = parseHHMM(value)
    if (!parsed) return null
    const d = defaultBase()
    d.setHours(parsed.hour, parsed.minute, 0, 0)
    return d
  }
  if (mode === 'date') return parseDateOnly(value)
  return parseLocalInput(value)
}

/**
 * Trigger button plus a floating calendar and/or time columns. The value stays a plain string
 * ('YYYY-MM-DD', 'HH:MM' or 'YYYY-MM-DDTHH:MM'); `name` mirrors it into a hidden input.
 */
export function DateTimePicker({
  mode,
  value,
  onChange,
  id,
  name,
  disabled,
  ariaLabel,
  placeholder,
}: Props) {
  const t = useTranslations('portal.picker')
  const locale = intlLocale(useLocale())
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const current = currentDate(mode, value)
  const base = current ?? (mode === 'date' ? new Date() : defaultBase())

  function displayValue(): string {
    if (mode === 'time') return value
    if (!current) return ''
    const date = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(current)
    if (mode === 'date') return date
    const time = formatHHMM(current.getHours(), current.getMinutes())
    return `${date} · ${time}`
  }
  const display = displayValue()

  function emit(date: Date) {
    if (mode === 'time') onChange(formatHHMM(date.getHours(), date.getMinutes()))
    else if (mode === 'date') onChange(toDateOnly(date))
    else onChange(toLocalInput(date))
  }

  function selectDate(picked: Date) {
    const next = new Date(base)
    next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate())
    emit(next)
    if (mode === 'date') setOpen(false)
  }

  function selectTime(hour: number, minute: number) {
    const next = new Date(base)
    next.setHours(hour, minute, 0, 0)
    emit(next)
  }

  const Icon = mode === 'time' ? Clock : CalendarDays
  const showCalendar = mode === 'date' || mode === 'datetime'
  const showTime = mode === 'time' || mode === 'datetime'

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="pt-input pt-pick"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={`pt-pick__value${display ? '' : ' pt-pick__value--ph'}`}>
          {display || placeholder || t('select')}
        </span>
        <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
      </button>

      {name ? <input type="hidden" name={name} value={value} /> : null}

      <Popover
        open={open && !disabled}
        anchorRef={triggerRef}
        onClose={() => setOpen(false)}
        label={ariaLabel}
      >
        <div className="pt-popover__body">
          {showCalendar ? <Calendar value={current} onSelect={selectDate} /> : null}
          {showTime ? (
            <div className="pt-popover__time">
              {mode === 'datetime' ? <span className="pt-popover__label">{t('time')}</span> : null}
              <TimeColumns
                hour={base.getHours()}
                minute={base.getMinutes()}
                onChange={selectTime}
              />
            </div>
          ) : null}
        </div>
        <div className="pt-popover__foot">
          <button type="button" className="pt-btn pt-btn--sm" onClick={() => setOpen(false)}>
            {t('done')}
          </button>
        </div>
      </Popover>
    </>
  )
}
