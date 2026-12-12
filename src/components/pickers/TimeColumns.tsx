'use client'

import { useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'

interface Props {
  hour: number
  minute: number
  onChange: (hour: number, minute: number) => void
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MINUTES = Array.from({ length: 60 }, (_, i) => i)

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function TimeColumns({ hour, minute, onChange }: Props) {
  const t = useTranslations('portal.picker')
  const hourCol = useRef<HTMLDivElement>(null)
  const minuteCol = useRef<HTMLDivElement>(null)
  const hourActive = useRef<HTMLButtonElement>(null)
  const minuteActive = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const center = (col: HTMLDivElement | null, opt: HTMLButtonElement | null) => {
      if (!col || !opt) return
      col.scrollTop = opt.offsetTop - col.clientHeight / 2 + opt.clientHeight / 2
    }
    center(hourCol.current, hourActive.current)
    center(minuteCol.current, minuteActive.current)
  }, [])

  return (
    <div className="pt-timecols">
      <div className="pt-timecol" ref={hourCol} role="group" aria-label={t('hour')}>
        {HOURS.map((h) => (
          <button
            key={h}
            type="button"
            ref={h === hour ? hourActive : undefined}
            className="pt-timecol__opt"
            aria-pressed={h === hour}
            onClick={() => onChange(h, minute)}
          >
            {pad(h)}
          </button>
        ))}
      </div>
      <div className="pt-timecol" ref={minuteCol} role="group" aria-label={t('minute')}>
        {MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            ref={m === minute ? minuteActive : undefined}
            className="pt-timecol__opt"
            aria-pressed={m === minute}
            onClick={() => onChange(hour, m)}
          >
            {pad(m)}
          </button>
        ))}
      </div>
    </div>
  )
}
