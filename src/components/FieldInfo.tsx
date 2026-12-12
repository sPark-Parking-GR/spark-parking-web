'use client'

import { Info } from 'lucide-react'

interface Props {
  text: string
  pos?: 'top' | 'right' | 'bottom'
}

export function FieldInfo({ text, pos = 'top' }: Props) {
  return (
    <button
      type="button"
      className="pt-finfo"
      data-tooltip={text}
      data-tooltip-pos={pos}
      aria-label={text}
    >
      <Info size={14} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}
