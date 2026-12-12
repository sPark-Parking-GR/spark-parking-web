// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { AnchorHTMLAttributes, MouseEvent, ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'
import el from '../../../messages/el.json'
import type { PaletteSearchResult } from '@/lib/palette-actions'

const push = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())
const searchPaletteRecords = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh: vi.fn() }),
  usePathname: () => '/dashboard/tariffs/1',
}))

// Stands in for next/link: navigates unless a capture-phase listener (the unsaved-changes
// guard) stopped the click first, as the real Link does.
vi.mock('next/link', async () => {
  const { createElement } = await import('react')
  type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }
  return {
    default: ({ href, prefetch: _prefetch, onClick, ...rest }: Props) =>
      createElement('a', {
        ...rest,
        href,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          event.preventDefault()
          push(href)
        },
      }),
  }
})

vi.mock('@/lib/palette-actions', () => ({
  searchPaletteRecords: (query: string) => searchPaletteRecords(query),
}))

import { navForOperator, navForPlatformAdmin } from '@/lib/nav'
import type { NavItem } from '@/lib/nav'
import { CommandPalette } from './CommandPalette'
import { filterEntries } from './CommandPaletteEntries'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

function renderPalette(items: NavItem[], extra?: ReactElement, locale: 'en' | 'el' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : el}>
      <CommandPalette items={items} />
      {extra}
    </NextIntlClientProvider>,
  )
}

const operatorAdmin = navForOperator('operator_admin', true)
const operatorStaff = navForOperator('operator_staff', true)
const platformAdmin = navForPlatformAdmin('platform_admin')

function optionNames(): string[] {
  return screen.queryAllByRole('option').map((option) => option.textContent ?? '')
}

function optionHrefs(): string[] {
  return screen.queryAllByRole('option').map((option) => option.getAttribute('href') ?? '')
}

async function openWithPill() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Search' }))
  return {
    user,
    input: screen.getByRole('combobox', { name: 'Search pages, actions and records' }),
  }
}

beforeEach(() => {
  window.history.replaceState(null, '', '/dashboard/tariffs/1')
  searchPaletteRecords.mockReset().mockResolvedValue({ ok: true, records: [] })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  push.mockReset()
  replace.mockReset()
})

describe('opening and closing', () => {
  it('opens from the pill, focuses the field and returns focus on Escape', async () => {
    renderPalette(operatorAdmin)
    const pill = screen.getByRole('button', { name: 'Search' })
    expect(pill).toHaveAttribute('aria-keyshortcuts', 'Control+K /')
    expect(within(pill).getByText('Ctrl K')).toBeInTheDocument()

    const { user, input } = await openWithPill()
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
    expect(input).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pill).toHaveFocus()
  })

  it('opens from the phone icon button', async () => {
    const user = userEvent.setup()
    renderPalette(operatorAdmin)
    await user.click(screen.getByRole('button', { name: 'Search pages, actions and records' }))
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
  })

  it('toggles on Ctrl+K and Cmd+K', async () => {
    const user = userEvent.setup()
    renderPalette(operatorAdmin)

    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
    await user.keyboard('{Meta>}k{/Meta}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens on / only when focus is not in a text field', async () => {
    const user = userEvent.setup()
    renderPalette(operatorAdmin, <input aria-label="Notes" />)

    await user.click(screen.getByRole('textbox', { name: 'Notes' }))
    await user.keyboard('/')
    expect(screen.queryByRole('dialog')).toBeNull()

    act(() => (document.activeElement as HTMLElement).blur())
    await user.keyboard('/')
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
  })

  it('keeps Tab inside the dialog', async () => {
    renderPalette(operatorAdmin)
    const { user, input } = await openWithPill()
    const close = screen.getByRole('button', { name: 'Close' })

    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(input).toHaveFocus()
    await user.tab({ shift: true })
    expect(close).toHaveFocus()
  })
})

describe('pages and actions', () => {
  it('filters pages as you type, matching descriptions after labels', async () => {
    renderPalette(operatorAdmin)
    const { user, input } = await openWithPill()

    await user.type(input, 'tarif')
    expect(optionNames()).toEqual(['Tariffs', 'New tariff plan'])
  })

  it('ignores Greek accents when matching', () => {
    const entries = [{ label: 'Τιμολόγηση' }, { label: 'Κρατήσεις' }]
    expect(filterEntries(entries, 'τιμολογηση')).toEqual([{ label: 'Τιμολόγηση' }])
  })

  it('moves with the arrow keys, Home and End, and opens the active option on Enter', async () => {
    renderPalette(operatorAdmin)
    const { user, input } = await openWithPill()
    const options = screen.getAllByRole('option')
    const [first, second] = options
    const last = options[options.length - 1]

    expect(input).toHaveAttribute('aria-activedescendant', first?.id)
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', second?.id)
    expect(second).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{End}')
    expect(input).toHaveAttribute('aria-activedescendant', last?.id)
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', first?.id)
    await user.keyboard('{ArrowUp}')
    expect(input).toHaveAttribute('aria-activedescendant', last?.id)
    await user.keyboard('{Home}{ArrowDown}{Enter}')

    expect(push).toHaveBeenCalledWith(second?.getAttribute('href'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('goes through the unsaved-changes guard instead of navigating past it', async () => {
    renderPalette(operatorAdmin, <DirtyEditor />)
    const { user, input } = await openWithPill()

    await user.type(input, 'bookings')
    await user.keyboard('{Enter}')

    const prompt = screen.getByRole('dialog', { name: 'Leave without saving?' })
    expect(push).not.toHaveBeenCalled()
    await user.click(within(prompt).getByRole('button', { name: 'Leave' }))
    expect(replace).toHaveBeenCalledWith('/dashboard/bookings')
  })

  it('renders in Greek', async () => {
    renderPalette(operatorAdmin, undefined, 'el')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Αναζήτηση' }))
    expect(screen.getByRole('group', { name: 'Σελίδες' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Νέος χώρος' })).toBeInTheDocument()
  })
})

describe('role gating', () => {
  it('never offers an operator a platform page or action', async () => {
    renderPalette(operatorAdmin)
    await openWithPill()
    expect(optionHrefs().filter((href) => href.startsWith('/admin'))).toEqual([])
    expect(optionNames()).toContain('New facility')
  })

  it('offers operator staff no create actions and no record search', async () => {
    vi.useFakeTimers()
    renderPalette(operatorStaff)
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.queryByRole('group', { name: 'Actions' })).toBeNull()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'harbour' } })
    act(() => vi.advanceTimersByTime(500))
    expect(searchPaletteRecords).not.toHaveBeenCalled()
  })

  it('shows a platform admin no account pages', async () => {
    renderPalette(platformAdmin)
    await openWithPill()
    const hrefs = optionHrefs()
    expect(hrefs).toContain('/admin/operators')
    expect(hrefs).toContain('/admin/admins')
    expect(hrefs).not.toContain('/admin/users')
    expect(hrefs).not.toContain('/admin/mobile-users')
  })
})

describe('record search', () => {
  function deferred() {
    let resolve: (value: PaletteSearchResult) => void = () => {}
    const promise = new Promise<PaletteSearchResult>((r) => {
      resolve = r
    })
    return { promise, resolve }
  }

  function openAndType(items: NavItem[], value: string) {
    renderPalette(items)
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    fireEvent.change(screen.getByRole('combobox'), { target: { value } })
  }

  it('waits for the debounce and two characters before asking', () => {
    vi.useFakeTimers()
    searchPaletteRecords.mockResolvedValue({ ok: true, records: [] })
    openAndType(operatorAdmin, 'h')
    act(() => vi.advanceTimersByTime(500))
    expect(searchPaletteRecords).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Type at least 2 characters')

    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: 'ha' } })
    act(() => vi.advanceTimersByTime(100))
    fireEvent.change(input, { target: { value: 'har' } })
    act(() => vi.advanceTimersByTime(199))
    expect(searchPaletteRecords).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(searchPaletteRecords).toHaveBeenCalledTimes(1)
    expect(searchPaletteRecords).toHaveBeenCalledWith('har')
  })

  it('shows loading, then the results as links to their detail pages', async () => {
    vi.useFakeTimers()
    const reply = deferred()
    searchPaletteRecords.mockReturnValue(reply.promise)
    openAndType(platformAdmin, 'harbour')
    act(() => vi.advanceTimersByTime(200))
    expect(screen.getByRole('status')).toHaveTextContent('Searching records…')

    await act(async () =>
      reply.resolve({
        ok: true,
        records: [
          {
            kind: 'facility',
            id: 'f1',
            label: 'Harbour Garage',
            sub: '1 Pier St',
            href: '/admin/facilities/f1',
          },
          { kind: 'operator', id: 'o1', label: 'Harbour Parking', href: '/admin/operators/o1' },
        ],
      }),
    )

    const facilities = screen.getByRole('group', { name: 'Facilities' })
    expect(within(facilities).getByRole('option', { name: /Harbour Garage/ })).toHaveAttribute(
      'href',
      '/admin/facilities/f1',
    )
    expect(
      within(screen.getByRole('group', { name: 'Operators' })).getByRole('option'),
    ).toHaveAttribute('href', '/admin/operators/o1')
    expect(screen.getByRole('status')).toHaveTextContent('')
  })

  it('drops a reply that arrives after a newer query', async () => {
    vi.useFakeTimers()
    const slow = deferred()
    const fast = deferred()
    searchPaletteRecords.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise)
    openAndType(operatorAdmin, 'harb')
    act(() => vi.advanceTimersByTime(200))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pier' } })
    act(() => vi.advanceTimersByTime(200))

    await act(async () =>
      fast.resolve({
        ok: true,
        records: [
          { kind: 'facility', id: 'p', label: 'Pier Lot', href: '/dashboard/facilities/p' },
        ],
      }),
    )
    await act(async () =>
      slow.resolve({
        ok: true,
        records: [
          { kind: 'facility', id: 'h', label: 'Harbour Lot', href: '/dashboard/facilities/h' },
        ],
      }),
    )

    expect(screen.getByRole('option', { name: /Pier Lot/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Harbour Lot/ })).toBeNull()
  })

  it('says so when nothing matches or the search fails', async () => {
    vi.useFakeTimers()
    searchPaletteRecords.mockResolvedValueOnce({ ok: true, records: [] })
    openAndType(operatorAdmin, 'zzzz')
    await act(async () => vi.advanceTimersByTime(200))
    expect(screen.getByRole('status')).toHaveTextContent('Nothing matches “zzzz”')

    searchPaletteRecords.mockResolvedValueOnce({ ok: true, records: [] })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'tariff' } })
    await act(async () => vi.advanceTimersByTime(200))
    expect(screen.getByRole('status')).toHaveTextContent('No matching records')

    searchPaletteRecords.mockResolvedValueOnce({ ok: false, error: 'failed' })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'tariffs' } })
    await act(async () => vi.advanceTimersByTime(200))
    expect(screen.getByRole('status')).toHaveTextContent('Records could not be searched')
  })
})

function DirtyEditor() {
  return <>{useUnsavedChangesGuard(true)}</>
}
