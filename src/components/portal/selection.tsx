'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/Spinner'
import { usePersistentSelection } from '@/lib/use-persistent-selection'
import { ConfirmDialog } from './ConfirmDialog'
import { Notice } from './Notice'
import { useToast } from './Toast'
import { useConfirmAction } from './useConfirmAction'
import type { ConfirmOutcome } from './useConfirmAction'

/** What a bulk server action came to. `error` is already translated. */
export type BulkOutcome = { ok: true } | { ok: false; error: string }

/**
 * One bulk operation over the selected rows. Everything here is serialisable so a server
 * component can declare it: `run` is a server action, and the copy is translated by the caller,
 * with `{count}` standing for how many rows were selected.
 */
export interface BulkAction {
  id: string
  label: string
  icon?: ReactNode
  tone?: 'default' | 'pri' | 'danger'
  run: (ids: string[]) => Promise<BulkOutcome>
  /** Full message key of the toast after a clean success; it receives `{count}`. */
  success: string
  /**
   * Ask first. Destructive or hard-to-undo operations should. `text` is a full message key that
   * receives `{count}`, so the plural is chosen when the button is pressed, not when it is drawn.
   */
  confirm?: { title: string; text: string; confirmLabel?: string }
  /** Most rows one call may carry; the API refuses more. */
  max?: number
}

interface SelectionState {
  selected: ReadonlySet<string>
  allSelected: boolean
  someSelected: boolean
  toggle: (id: string) => void
  toggleAll: () => void
  clear: () => void
}

const SelectionContext = createContext<SelectionState | null>(null)

export function useSelection(): SelectionState {
  const ctx = useContext(SelectionContext)
  if (!ctx) throw new Error('useSelection must be used inside a SelectionProvider')
  return ctx
}

interface ProviderProps {
  /** sessionStorage key. A paged list keeps its picks while the person pages. */
  storageKey: string
  /** Ids of the rows on this page. Select-all toggles only these. */
  ids: string[]
  children: ReactNode
}

export function SelectionProvider({ storageKey, ids, children }: ProviderProps) {
  const [selected, setSelected] = usePersistentSelection(storageKey)

  const value = useMemo<SelectionState>(() => {
    const allSelected = ids.length > 0 && ids.every((id) => selected.has(id))
    const someSelected = ids.some((id) => selected.has(id))
    return {
      selected,
      allSelected,
      someSelected,
      toggle: (id) => {
        const next = new Set(selected)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        setSelected(next)
      },
      toggleAll: () => {
        const next = new Set(selected)
        for (const id of ids) {
          if (allSelected) next.delete(id)
          else next.add(id)
        }
        setSelected(next)
      },
      clear: () => setSelected(new Set()),
    }
  }, [selected, setSelected, ids])

  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>
}

/** Select-all for the rows on the page; indeterminate while only some are picked. */
export function SelectAllCheck({ children }: { children?: ReactNode }) {
  const t = useTranslations('portal.selection')
  const { allSelected, someSelected, toggleAll } = useSelection()
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = someSelected && !allSelected
  }, [someSelected, allSelected])

  return (
    <label className="pt-check">
      <input
        ref={ref}
        type="checkbox"
        checked={allSelected}
        onChange={toggleAll}
        aria-label={t('selectAll')}
      />
      {children}
    </label>
  )
}

export function RowCheck({ id, name }: { id: string; name: string }) {
  const t = useTranslations('portal.selection')
  const { selected, toggle } = useSelection()
  return (
    <label className="pt-check" aria-label={t('selectOne', { name })}>
      <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} />
    </label>
  )
}

const TONE_CLASS = { default: '', pri: ' pt-btn--pri', danger: ' pt-btn--danger-soft' } as const
const DEFAULT_MAX = 500

/** The bar itself: count, the caller's buttons, Clear. Hidden while nothing is selected. */
export function BulkToolbar({ pending, children }: { pending?: boolean; children: ReactNode }) {
  const t = useTranslations('portal.selection')
  const { selected, clear } = useSelection()
  if (selected.size === 0) return null
  return (
    <div className="pt-bulk" role="toolbar" aria-label={t('bulkLabel')}>
      <span className="pt-bulk__count" role="status">
        {t('count', { count: selected.size })}
        {pending ? <Spinner size={14} /> : null}
      </span>
      <div className="pt-bulk__actions">{children}</div>
      <button
        type="button"
        className="pt-btn pt-btn--quiet pt-btn--sm pt-bulk__clear"
        onClick={clear}
      >
        {t('clear')}
      </button>
    </div>
  )
}

interface BarProps {
  actions: BulkAction[]
}

/**
 * The toolbar that appears once rows are picked: the count, one button per operation the entity
 * supports, and Clear. A confirm-gated operation opens a dialog first; every other runs at once.
 * Success toasts, clears the selection and refreshes the page's data.
 */
export function BulkBar({ actions }: BarProps) {
  const t = useTranslations('portal.selection')
  const tAny = useTranslations() as unknown as (key: string, values: { count: number }) => string
  const router = useRouter()
  const { show } = useToast()
  const { selected, clear } = useSelection()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [current, setCurrent] = useState<BulkAction | null>(null)
  const [targets, setTargets] = useState<string[]>([])

  const finish = () => {
    clear()
    router.refresh()
  }

  const confirmed = useConfirmAction({
    successMessage: current ? tAny(current.success, { count: targets.length }) : '',
    onSuccess: finish,
    run: async (): Promise<ConfirmOutcome> => {
      if (!current) return { ok: true }
      const res = await current.run(targets)
      if (!res.ok) router.refresh()
      return res
    },
  })

  if (selected.size === 0) return null

  const start = (action: BulkAction) => {
    const ids = Array.from(selected)
    const max = action.max ?? DEFAULT_MAX
    if (ids.length > max) {
      setError(t('tooMany', { max }))
      return
    }
    setError(null)
    setCurrent(action)
    setTargets(ids)
    if (action.confirm) {
      confirmed.openDialog()
      return
    }
    startTransition(async () => {
      const res = await action.run(ids)
      if (!res.ok) {
        setError(res.error)
        router.refresh()
        return
      }
      show(tAny(action.success, { count: ids.length }))
      finish()
    })
  }

  const confirm = current?.confirm

  return (
    <>
      {error ? (
        <Notice tone="bad" role="alert">
          {error}
        </Notice>
      ) : null}
      <BulkToolbar pending={pending}>
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={`pt-btn pt-btn--sm${TONE_CLASS[action.tone ?? 'default']}`}
            disabled={pending}
            onClick={() => start(action)}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </BulkToolbar>
      {confirm ? (
        <ConfirmDialog
          {...confirmed.dialogProps}
          title={confirm.title}
          text={tAny(confirm.text, { count: targets.length })}
          cancelLabel={t('cancel')}
          confirmLabel={confirm.confirmLabel ?? current?.label ?? ''}
          pendingLabel={t('working')}
          tone={current?.tone === 'danger' ? 'danger' : 'pri'}
        />
      ) : null}
    </>
  )
}
