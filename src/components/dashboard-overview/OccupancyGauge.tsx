'use client'

import { Clock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useState } from 'react'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { useCountUp } from './useCountUp'

type Props = { ratio: number } & (
  | { bookedMinutes: number; capacityMinutes: number; detail?: undefined }
  | { detail: string; bookedMinutes?: undefined; capacityMinutes?: undefined }
)

const RADIUS = 84
const ARC_LENGTH = Math.PI * RADIUS

export function OccupancyGauge({ ratio, bookedMinutes, capacityMinutes, detail }: Props) {
  const t = useTranslations('overview.occupancyPanel')
  const f = useDashboardFormatters()
  const gradientId = useId()
  const clamped = Math.min(1, Math.max(0, ratio))
  const [drawn, setDrawn] = useState(0)
  const shown = useCountUp(clamped)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(clamped))
    return () => cancelAnimationFrame(frame)
  }, [clamped])

  return (
    <>
      <div
        className="pt-gauge pt-rise"
        role="img"
        aria-label={`${t('title')} ${f.percent(clamped)}`}
        data-state="data"
      >
        <svg viewBox="0 0 200 112">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="1">
              <stop offset="0" className="pt-stop-deep" />
              <stop offset="1" className="pt-stop-pri2" />
            </linearGradient>
          </defs>
          <path className="pt-gauge__trk" d="M16 100a84 84 0 0 1 168 0" />
          <path
            className="pt-gauge__val"
            d="M16 100a84 84 0 0 1 168 0"
            stroke={`url(#${gradientId})`}
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={ARC_LENGTH * (1 - drawn)}
            style={clamped === 0 ? { opacity: 0 } : undefined}
          />
        </svg>
        <div className="pt-gauge__num">
          <b>{f.percent(shown)}</b>
          <small>{t('ofCapacity')}</small>
        </div>
      </div>
      <div className="pt-side pt-rise" style={{ ['--i' as string]: 2 }}>
        <div className="pt-cap">
          <Clock size={16} strokeWidth={1.8} aria-hidden="true" />
          {detail ??
            t('detail', {
              booked: f.hours(bookedMinutes),
              capacity: f.hours(capacityMinutes),
            })}
        </div>
        <div className="pt-legend" aria-hidden="true">
          <span>
            <i />
            {t('legendBooked')}
          </span>
          <span>
            <i className="is-free" />
            {t('legendAvailable')}
          </span>
        </div>
      </div>
    </>
  )
}
