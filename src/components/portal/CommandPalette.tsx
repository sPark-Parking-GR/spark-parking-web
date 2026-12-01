'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  Building2,
  CircleUserRound,
  CornerDownLeft,
  Plus,
  Search,
  Store,
  UserPlus,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Modal } from '@/components/Modal'
import { NAV_ICONS } from '@/components/nav-icons'
import { PROFILE_HREF } from '@/components/ProfileLink'
import { Spinner } from '@/components/Spinner'
import type { PaletteRecordKind } from '@/lib/palette-actions'
import type { NavItem } from '@/lib/nav'
import { canSearchRecords, filterEntries, paletteActionsFor } from './CommandPaletteEntries'
import type { PaletteActionId } from './CommandPaletteEntries'
import {
  MAX_QUERY,
  MIN_RECORD_QUERY,
  useApplePlatform,
  useFocusTrap,
  usePaletteRecords,
  usePaletteShortcut,
} from './useCommandPalette'

type SectionId = 'pages' | 'actions' | PaletteRecordKind

interface Entry {
  key: string
  section: SectionId
  label: string
  hint?: string
  sub?: string
  href: string
  Icon: LucideIcon
}

const ACTION_ICONS: Record<PaletteActionId, LucideIcon> = {
  newFacility: Plus,
  newTariff: Plus,
  newOperatorPlan: Plus,
  newDriverPlan: Plus,
  inviteOperator: UserPlus,
  inviteAdmin: UserPlus,
  inviteTeam: UserPlus,
}

const RECORD_ICONS: Record<PaletteRecordKind, LucideIcon> = {
  facility: Building2,
  operator: Store,
  user: Users,
}

const SECTION_ORDER: SectionId[] = ['pages', 'actions', 'facility', 'operator', 'user']

/**
 * The header search: a pill (wide screens) and an icon button (narrower) that open a command
 * palette over the shell, also on Ctrl/⌘+K and `/`. Every result is a link, so in-app navigation
 * passes through the unsaved-changes guard like any other link click.
 */
export function CommandPalette({ items }: { items: NavItem[] }) {
  const t = useTranslations('portal.palette')
  const shell = useTranslations('shell')
  const pathname = usePathname()
  const apple = useApplePlatform()
  // Bound to the page it was opened on, so finishing a navigation closes it with no effect.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn !== null && openOn === pathname
  const inputRef = useRef<HTMLInputElement>(null)

  const setOpen = useCallback((next: boolean) => setOpenOn(next ? pathname : null), [pathname])
  const close = useCallback(() => setOpenOn(null), [])
  usePaletteShortcut(open, setOpen)

  // Runs after Modal's own open effect (a child's), which records the opener for focus return.
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const shortcut = apple ? t('shortcutApple') : t('shortcutOther')
  const keyshortcuts = apple ? 'Meta+K /' : 'Control+K /'

  return (
    <>
      <button
        type="button"
        className="ds-search"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts={keyshortcuts}
        onClick={() => setOpen(true)}
      >
        <Search size={18} strokeWidth={1.8} aria-hidden="true" />
        <span>{shell('searchLabel')}</span>
        <kbd aria-hidden="true">{shortcut}</kbd>
      </button>
      <button
        type="button"
        className="ds-ibtn ds-search-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts={keyshortcuts}
        aria-label={t('open')}
        data-tooltip={t('open')}
        data-tooltip-pos="bottom"
        onClick={() => setOpen(true)}
      >
        <Search size={20} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <Modal open={open} onClose={close} title={t('title')} wide>
        <PalettePanel items={items} inputRef={inputRef} onPick={close} />
      </Modal>
    </>
  )
}

function PalettePanel({
  items,
  inputRef,
  onPick,
}: {
  items: NavItem[]
  inputRef: RefObject<HTMLInputElement | null>
  onPick: () => void
}) {
  const t = useTranslations('portal.palette')
  const nav = useTranslations('nav')
  const shell = useTranslations('shell')
  const baseId = useId()
  const listId = `${baseId}-list`
  const statusId = `${baseId}-status`
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  useFocusTrap(inputRef, true)

  const searchable = canSearchRecords(items)
  const records = usePaletteRecords(query, searchable)
  const term = query.trim()

  const staticEntries = useMemo<Entry[]>(() => {
    const pages: Entry[] = [
      ...items.map((item) => ({
        key: `page:${item.href}`,
        section: 'pages' as const,
        label: nav(item.icon),
        hint: nav(`descriptions.${item.icon}`),
        href: item.href,
        Icon: NAV_ICONS[item.icon],
      })),
      {
        key: `page:${PROFILE_HREF}`,
        section: 'pages',
        label: shell('profile'),
        href: PROFILE_HREF,
        Icon: CircleUserRound,
      },
    ]
    const actions: Entry[] = paletteActionsFor(items).map((action) => ({
      key: `action:${action.href}`,
      section: 'actions',
      label: t(`actions.${action.id}`),
      href: action.href,
      Icon: ACTION_ICONS[action.id],
    }))
    return [...pages, ...actions]
  }, [items, nav, shell, t])

  const entries = useMemo<Entry[]>(() => {
    const found =
      records.status === 'done'
        ? records.records.map((record) => ({
            key: `${record.kind}:${record.id}`,
            section: record.kind,
            label: record.label,
            ...(record.sub ? { sub: record.sub } : {}),
            href: record.href,
            Icon: RECORD_ICONS[record.kind],
          }))
        : []
    const matched = filterEntries(staticEntries, term)
    return SECTION_ORDER.flatMap((section) => [
      ...matched.filter((entry) => entry.section === section),
      ...found.filter((entry) => entry.section === section),
    ])
  }, [staticEntries, records, term])

  const active = entries.length === 0 ? -1 : Math.min(activeIndex, entries.length - 1)
  const optionId = (index: number) => `${baseId}-opt-${index}`
  const activeId = active >= 0 ? optionId(active) : undefined

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' })
  }, [activeId])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = entries.length - 1
    if (last < 0) return
    const moves: Record<string, number> = {
      ArrowDown: active >= last ? 0 : active + 1,
      ArrowUp: active <= 0 ? last : active - 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (next !== undefined) {
      event.preventDefault()
      setActiveIndex(next)
    } else if (event.key === 'Enter' && activeId) {
      event.preventDefault()
      // A real click on the option link: Link navigates, and an armed unsaved-changes guard
      // intercepts it exactly as it would a mouse click.
      document.getElementById(activeId)?.click()
    }
  }

  const status = (() => {
    if (records.status === 'loading') return t('searching')
    if (records.status === 'error') return t('recordsFailed')
    if (entries.length === 0 && term) return t('noResults', { query: term })
    if (records.status === 'done' && records.records.length === 0) return t('noRecords')
    if (searchable && term.length > 0 && term.length < MIN_RECORD_QUERY) return t('minChars')
    return ''
  })()

  return (
    <div className="pt-palette">
      <div className="pt-palette__field">
        <Search size={18} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={t('inputLabel')}
          aria-expanded={entries.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-describedby={statusId}
          placeholder={t('placeholder')}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={MAX_QUERY}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={onKeyDown}
        />
      </div>

      <div className="pt-palette__results">
        <div id={listId} role="listbox" aria-label={t('title')} className="pt-palette__list">
          {SECTION_ORDER.map((section) => {
            const inSection = entries.filter((entry) => entry.section === section)
            if (inSection.length === 0) return null
            const headId = `${baseId}-${section}`
            return (
              <div key={section} role="group" aria-labelledby={headId}>
                <div id={headId} role="presentation" className="pt-palette__head">
                  {section === 'pages' || section === 'actions'
                    ? t(`sections.${section}`)
                    : t(`kinds.${section}`)}
                </div>
                {inSection.map((entry) => {
                  const i = entries.indexOf(entry)
                  return (
                    <Link
                      key={entry.key}
                      id={optionId(i)}
                      href={entry.href}
                      prefetch={false}
                      role="option"
                      tabIndex={-1}
                      aria-selected={i === active}
                      className="pt-palette__opt"
                      onMouseMove={() => {
                        if (i !== active) setActiveIndex(i)
                      }}
                      onClick={onPick}
                    >
                      <span className="pt-palette__ic" aria-hidden="true">
                        <entry.Icon size={16} strokeWidth={1.8} />
                      </span>
                      <span className="pt-palette__main">
                        <span className="pt-trunc">{entry.label}</span>
                        {entry.sub ? <small className="pt-trunc">{entry.sub}</small> : null}
                      </span>
                      <CornerDownLeft
                        className="pt-palette__enter"
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </div>
        <p id={statusId} role="status" className="pt-palette__note">
          {records.status === 'loading' ? <Spinner size={14} /> : null}
          {status}
        </p>
      </div>

      <div className="pt-palette__foot" aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd>
          {t('hints.move')}
        </span>
        <span>
          <kbd>↵</kbd>
          {t('hints.open')}
        </span>
        <span>
          <kbd>{t('keys.esc')}</kbd>
          {t('hints.close')}
        </span>
      </div>
    </div>
  )
}
