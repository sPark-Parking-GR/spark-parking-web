'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export interface SegmentedOption<V extends string> {
  value: V
  label: string
  icon?: ReactNode
  /** Not selectable; `hint` says why, as a tooltip. */
  disabled?: boolean
  hint?: string
}

interface Props<V extends string> {
  label: string
  options: readonly SegmentedOption<V>[]
  value: V
  onChange: (value: V) => void
  /** Icons only under 480px content width; labels stay as accessible names. */
  iconsOnNarrow?: boolean
}

/** Single-choice segmented control with the overview's sliding gradient thumb. */
export function Segmented<V extends string>({
  label,
  options,
  value,
  onChange,
  iconsOnNarrow,
}: Props<V>) {
  const buttons = useRef<Partial<Record<string, HTMLButtonElement | null>>>({})
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = buttons.current[value]
      if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    const host = buttons.current[value]?.parentElement
    if (!host || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [value])

  return (
    <div
      className={`pt-seg${iconsOnNarrow ? ' pt-seg--icons' : ''}`}
      role="group"
      aria-label={label}
    >
      {thumb ? (
        <span
          className="pt-seg__thumb"
          aria-hidden="true"
          style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
        />
      ) : null}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          ref={(el) => {
            buttons.current[option.value] = el
          }}
          aria-pressed={option.value === value}
          aria-label={iconsOnNarrow ? option.label : undefined}
          disabled={option.disabled}
          data-tooltip={option.disabled ? option.hint : undefined}
          data-tooltip-pos={option.disabled && option.hint ? 'bottom' : undefined}
          onClick={() => {
            if (option.value !== value) onChange(option.value)
          }}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  )
}
