'use client'

import { useMemo } from 'react'
import { SearchSelect } from '@/components/portal/SearchSelect'

export interface OperatorPickerOption {
  id: string
  name: string
  subtitle: string
}

interface Props {
  operators: OperatorPickerOption[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
  noResultsLabel: string
  disabled?: boolean
  className?: string
  id?: string
  invalid?: boolean
  describedBy?: string
}

export function OperatorPicker({ operators, ...rest }: Props) {
  const options = useMemo(
    () => operators.map((o) => ({ value: o.id, label: o.name, hint: o.subtitle })),
    [operators],
  )
  return <SearchSelect options={options} clearOnType {...rest} />
}
