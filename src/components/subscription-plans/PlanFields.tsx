'use client'

import { useTranslations } from 'next-intl'
import { Field } from '@/components/portal/Field'
import { SwitchField } from '@/components/portal/SwitchField'

interface IntervalOption {
  value: string
  label: string
}

interface DetailsProps {
  /** Both namespaces define `meta.{code,name,description,price,currency,interval}` and `meta.info.*`. */
  namespace: 'driverPlans' | 'operatorPlans'
  mode: 'create' | 'edit'
  code: string
  name: string
  description: string
  price: string
  currency: string
  interval: string
  intervalOptions: IntervalOption[]
  /** Explains why the code cannot be edited once the plan exists. */
  codeHelp?: string
  onCode: (value: string) => void
  onName: (value: string) => void
  onDescription: (value: string) => void
  onPrice: (value: string) => void
  onCurrency: (value: string) => void
  onInterval: (value: string) => void
}

/** Identity and pricing fields of a subscription plan, shared by both plan editors. */
export function PlanDetailsFields({
  namespace,
  mode,
  code,
  name,
  description,
  price,
  currency,
  interval,
  intervalOptions,
  codeHelp,
  onCode,
  onName,
  onDescription,
  onPrice,
  onCurrency,
  onInterval,
}: DetailsProps) {
  const t = useTranslations(namespace)
  const editing = mode === 'edit'
  const help = editing ? codeHelp : undefined

  return (
    <div className="pt-grid2">
      <Field
        id="plan-code"
        label={t('meta.code')}
        info={editing ? undefined : t('meta.info.code')}
        help={help}
      >
        <input
          id="plan-code"
          className="pt-input pt-mono"
          type="text"
          value={code}
          readOnly={editing}
          autoComplete="off"
          aria-describedby={help ? 'plan-code-help' : undefined}
          onChange={(e) => onCode(e.target.value)}
        />
      </Field>

      <Field id="plan-name" label={t('meta.name')} info={t('meta.info.name')}>
        <input
          id="plan-name"
          className="pt-input"
          type="text"
          value={name}
          onChange={(e) => onName(e.target.value)}
        />
      </Field>

      <Field
        id="plan-description"
        label={t('meta.description')}
        info={t('meta.info.description')}
        className="pt-span"
      >
        <textarea
          id="plan-description"
          className="pt-input"
          rows={3}
          value={description}
          onChange={(e) => onDescription(e.target.value)}
        />
      </Field>

      <Field id="plan-price" label={t('meta.price')} info={t('meta.info.price')}>
        <input
          id="plan-price"
          className="pt-input"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          value={price}
          onChange={(e) => onPrice(e.target.value)}
        />
      </Field>

      <Field id="plan-currency" label={t('meta.currency')} info={t('meta.info.currency')}>
        <input
          id="plan-currency"
          className="pt-input"
          type="text"
          maxLength={3}
          value={currency}
          onChange={(e) => onCurrency(e.target.value)}
        />
      </Field>

      <Field id="plan-interval" label={t('meta.interval')} info={t('meta.info.interval')}>
        <select
          id="plan-interval"
          className="pt-select"
          value={interval}
          onChange={(e) => onInterval(e.target.value)}
        >
          {intervalOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    </div>
  )
}

interface ListingProps {
  isPublicLabel: string
  isPublicInfo: string
  sortOrderLabel: string
  sortOrderInfo: string
  isPublic: boolean
  sortOrder: string
  onIsPublic: (value: boolean) => void
  onSortOrder: (value: string) => void
}

/** Catalog listing fields (sort order and public switch), shared by both plan editors. */
export function PlanListingFields({
  isPublicLabel,
  isPublicInfo,
  sortOrderLabel,
  sortOrderInfo,
  isPublic,
  sortOrder,
  onIsPublic,
  onSortOrder,
}: ListingProps) {
  return (
    <div className="pt-grid2">
      <Field id="plan-sort-order" label={sortOrderLabel} info={sortOrderInfo}>
        <input
          id="plan-sort-order"
          className="pt-input"
          type="number"
          min="0"
          step="1"
          value={sortOrder}
          onChange={(e) => onSortOrder(e.target.value)}
        />
      </Field>
      <SwitchField
        id="plan-is-public"
        label={isPublicLabel}
        info={isPublicInfo}
        checked={isPublic}
        onChange={onIsPublic}
      />
    </div>
  )
}
