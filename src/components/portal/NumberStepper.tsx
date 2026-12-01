'use client'

import { Minus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface Props {
  /** Id of the value, so a `Field` label can point at it. */
  id: string
  /** What the number is, for the button names ("Decrease grace minutes"). */
  label: string
  value: number
  onChange: (value: number) => void
  step?: number
  min?: number
  max?: number
  disabled?: boolean
  formatValue?: (value: number) => string
}

function clamp(value: number, min: number, max?: number): number {
  const withMin = Math.max(value, min)
  return max === undefined ? withMin : Math.min(withMin, max)
}

/** – value + control for small bounded numbers where typing is slower than clicking. */
export function NumberStepper({
  id,
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max,
  disabled,
  formatValue = String,
}: Props) {
  const t = useTranslations('portal.stepper')
  const canDecrease = !disabled && value > min
  const canIncrease = !disabled && (max === undefined || value < max)

  return (
    <div
      className="pt-stepper"
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
    >
      <button
        type="button"
        className="pt-ibtn pt-ibtn--sm"
        disabled={!canDecrease}
        aria-label={t('decrease', { label })}
        onClick={() => onChange(clamp(value - step, min, max))}
      >
        <Minus size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <output id={id}>{formatValue(value)}</output>
      <button
        type="button"
        className="pt-ibtn pt-ibtn--sm"
        disabled={!canIncrease}
        aria-label={t('increase', { label })}
        onClick={() => onChange(clamp(value + step, min, max))}
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
