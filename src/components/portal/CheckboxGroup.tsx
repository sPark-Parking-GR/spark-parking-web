import { FieldInfo } from '@/components/FieldInfo'

interface Option {
  value: string
  label: string
}

interface Props {
  legend: string
  info?: string
  options: Option[]
  selected: readonly string[]
  onToggle: (value: string, checked: boolean) => void
}

/** Several independent choices under one legend (a feature list). */
export function CheckboxGroup({ legend, info, options, selected, onToggle }: Props) {
  return (
    <fieldset className="pt-fieldset">
      <legend className="pt-label">
        {legend}
        {info ? <FieldInfo text={info} /> : null}
      </legend>
      {options.map((option) => (
        <label className="pt-check" key={option.value}>
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            onChange={(e) => onToggle(option.value, e.target.checked)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}
