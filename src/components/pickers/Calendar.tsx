'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { intlLocale } from '@/lib/dashboard-format'
import { sameDay } from '@/lib/datetime'

interface Props {
  value: Date | null
  onSelect: (date: Date) => void
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function Calendar({ value, onSelect }: Props) {
  const t = useTranslations('portal.picker')
  const locale = intlLocale(useLocale())
  const today = new Date()
  const [view, setView] = useState(() => startOfMonth(value ?? today))

  const first = startOfMonth(view)
  const leading = (first.getDay() + 6) % 7
  const gridStart = new Date(first)
  gridStart.setDate(1 - leading)

  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    return d
  })

  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const weekdays = days.slice(0, 7).map((d) => weekdayFmt.format(d))
  const dayLabelFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })

  function shift(delta: number) {
    setView(new Date(view.getFullYear(), view.getMonth() + delta, 1))
  }

  return (
    <div className="pt-cal">
      <div className="pt-cal__head">
        <button
          type="button"
          className="pt-ibtn pt-ibtn--sm"
          onClick={() => shift(-1)}
          aria-label={t('previousMonth')}
        >
          <ChevronLeft size={16} strokeWidth={2.25} aria-hidden="true" />
        </button>
        <span className="pt-cal__title" aria-live="polite">
          {monthFmt.format(view)}
        </span>
        <button
          type="button"
          className="pt-ibtn pt-ibtn--sm"
          onClick={() => shift(1)}
          aria-label={t('nextMonth')}
        >
          <ChevronRight size={16} strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>

      <div className="pt-cal__grid" aria-hidden="true">
        {weekdays.map((w) => (
          <span key={w} className="pt-cal__dow">
            {w}
          </span>
        ))}
      </div>

      <div className="pt-cal__grid">
        {days.map((d) => {
          const muted = d.getMonth() !== view.getMonth()
          const isToday = sameDay(d, today)
          const cls = [
            'pt-cal__day',
            muted ? 'pt-cal__day--muted' : '',
            isToday ? 'pt-cal__day--today' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={d.getTime()}
              type="button"
              className={cls}
              aria-pressed={value ? sameDay(d, value) : false}
              aria-current={isToday ? 'date' : undefined}
              aria-label={dayLabelFmt.format(d)}
              onClick={() => onSelect(d)}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
