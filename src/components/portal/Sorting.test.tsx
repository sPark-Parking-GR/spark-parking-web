// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'
import el from '../../../messages/el.json'

const replace = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ current: '' }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace, push: vi.fn() }),
  usePathname: () => '/admin/things',
  useSearchParams: () => new URLSearchParams(search.current),
}))
vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace: namespace as never }),
  getLocale: async () => 'en',
}))

import { InviteTable } from '@/components/InviteTable'
import { PageHeader } from '@/components/PageHeader'
import { TeamInvitesTable } from '@/components/TeamInvitesTable'
import { sortTariffPlans } from '@/components/tariff-sort'
import type { TariffPlanListItem } from '@/lib/tariff-api'
import { Breadcrumbs } from './Breadcrumbs'
import { ToastProvider } from './Toast'
import { DataTable } from './DataTable'
import type { DataColumn } from './DataTable'
import { nextSort, parseSort, sortRows } from './sort'

function renderIntl(ui: ReactElement, locale: 'en' | 'el' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : el}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

const historyReplace = vi.spyOn(window.history, 'replaceState')

afterEach(() => {
  cleanup()
  replace.mockReset()
  historyReplace.mockClear()
  search.current = ''
})

interface Row {
  id: string
  name: string
  count: number
  at: string
}

const rows: Row[] = [
  { id: 'a', name: 'Charlie', count: 10, at: '2026-03-01' },
  { id: 'b', name: 'alpha', count: 2, at: '2026-05-01' },
  { id: 'c', name: 'Bravo', count: 33, at: '2026-01-01' },
]

const columns: DataColumn<Row>[] = [
  {
    id: 'name',
    header: 'Name',
    kind: 'primary',
    cell: (r) => r.name,
    sort: { value: (r) => r.name },
  },
  {
    id: 'count',
    header: 'Count',
    kind: 'num',
    cell: (r) => String(r.count),
    sort: { value: (r) => r.count },
  },
  {
    id: 'at',
    header: 'Added',
    kind: 'date',
    cell: (r) => r.at,
    sort: { value: (r) => r.at, firstDir: 'desc' },
  },
  { id: 'plain', header: 'Plain', cell: () => 'x' },
]

const empty = { icon: null, title: 'Nothing here' }

function table(extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return (
    <DataTable
      id="t"
      title="Things"
      rows={rows}
      rowKey={(r) => r.id}
      columns={columns}
      empty={empty}
      {...extra}
    />
  )
}

function bodyNames() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
}

describe('sort helpers', () => {
  it('ignores unknown keys and defaults the direction to ascending', () => {
    expect(parseSort('name', 'desc', ['name'])).toEqual({ key: 'name', dir: 'desc' })
    expect(parseSort('name', 'sideways', ['name'])).toEqual({ key: 'name', dir: 'asc' })
    expect(parseSort('secret', 'asc', ['name'])).toBeNull()
    expect(parseSort(null, null, ['name'])).toBeNull()
  })

  it('cycles a column and falls back to the default order', () => {
    const fallback = { key: 'created', dir: 'desc' } as const
    expect(nextSort(fallback, 'name', 'asc', fallback)).toEqual({ key: 'name', dir: 'asc' })
    expect(nextSort({ key: 'name', dir: 'asc' }, 'name', 'asc', fallback)).toEqual({
      key: 'name',
      dir: 'desc',
    })
    expect(nextSort({ key: 'created', dir: 'asc' }, 'created', 'desc', fallback)).toBeNull()
    expect(nextSort({ key: 'name', dir: 'desc' }, 'name', 'asc', null)).toBeNull()
  })

  it('sorts numbers numerically and text naturally, keeping empty values last', () => {
    const items = [{ v: 10 }, { v: null }, { v: 2 }, { v: 33 }]
    expect(sortRows(items, (i) => i.v, 'asc').map((i) => i.v)).toEqual([2, 10, 33, null])
    expect(sortRows(items, (i) => i.v, 'desc').map((i) => i.v)).toEqual([33, 10, 2, null])
    const names = [{ v: 'item 10' }, { v: 'Item 2' }]
    expect(sortRows(names, (i) => i.v, 'asc').map((i) => i.v)).toEqual(['Item 2', 'item 10'])
  })
})

describe('DataTable sorting', () => {
  it('keeps the delivered order and marks no column while no sort is set', () => {
    renderIntl(table())
    expect(bodyNames()).toEqual(['Charlie', 'alpha', 'Bravo'])
    for (const header of screen.getAllByRole('columnheader')) {
      expect(header).not.toHaveAttribute('aria-sort')
    }
  })

  it('shows the default sort as active without reordering the rows', () => {
    renderIntl(table({ sort: { default: { key: 'count', dir: 'desc' } } }))
    expect(screen.getByRole('columnheader', { name: 'Count' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    expect(bodyNames()).toEqual(['Charlie', 'alpha', 'Bravo'])
  })

  it('sorts client-side from the URL and reports the direction on the head', () => {
    search.current = 'sort=name&dir=asc'
    renderIntl(table())
    expect(bodyNames()).toEqual(['alpha', 'Bravo', 'Charlie'])
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
  })

  it('compares counts as numbers, not text', () => {
    search.current = 'sort=count&dir=asc'
    renderIntl(table())
    expect(bodyNames()).toEqual(['alpha', 'Charlie', 'Bravo'])
  })

  it('writes the next sort to the URL, keeping other params and dropping the page', async () => {
    search.current = 'q=park&skip=40'
    const user = userEvent.setup()
    renderIntl(table())

    await user.click(within(screen.getByRole('columnheader', { name: 'Name' })).getByRole('button'))
    expect(historyReplace).toHaveBeenLastCalledWith(
      null,
      '',
      '/admin/things?q=park&sort=name&dir=asc',
    )
  })

  it('starts a date column newest-first, flips it, then drops the sort', async () => {
    const user = userEvent.setup()
    const { rerender } = renderIntl(table())
    await user.click(
      within(screen.getByRole('columnheader', { name: 'Added' })).getByRole('button'),
    )
    expect(historyReplace).toHaveBeenLastCalledWith(null, '', '/admin/things?sort=at&dir=desc')

    search.current = 'sort=at&dir=desc'
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        {table()}
      </NextIntlClientProvider>,
    )
    await user.click(
      within(screen.getByRole('columnheader', { name: 'Added' })).getByRole('button'),
    )
    expect(historyReplace).toHaveBeenLastCalledWith(null, '', '/admin/things?sort=at&dir=asc')

    search.current = 'sort=at&dir=asc'
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        {table()}
      </NextIntlClientProvider>,
    )
    await user.click(
      within(screen.getByRole('columnheader', { name: 'Added' })).getByRole('button'),
    )
    expect(historyReplace).toHaveBeenLastCalledWith(null, '', '/admin/things')
  })

  it('removes the params when a click lands back on the default order', async () => {
    search.current = 'sort=count&dir=asc'
    const user = userEvent.setup()
    renderIntl(table({ sort: { default: { key: 'count', dir: 'desc' } } }))

    await user.click(
      within(screen.getByRole('columnheader', { name: 'Count' })).getByRole('button'),
    )
    expect(historyReplace).toHaveBeenLastCalledWith(null, '', '/admin/things')
  })

  it('leaves unsortable columns as plain heads', () => {
    renderIntl(table())
    expect(
      within(screen.getByRole('columnheader', { name: 'Plain' })).queryByRole('button'),
    ).toBeNull()
  })

  it('is not sortable at all unless a column opts in', () => {
    renderIntl(table({ columns: columns.map(({ sort: _sort, ...col }) => col) }))
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('combobox', { name: 'Sort by' })).toBeNull()
  })

  it('does not reorder rows a page already sorted before paging them', () => {
    search.current = 'sort=name&dir=desc'
    renderIntl(table({ sort: { presorted: true } }))
    expect(bodyNames()).toEqual(['Charlie', 'alpha', 'Bravo'])
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
  })

  it('reads its own params when a page holds two sortable tables', () => {
    search.current = 'sort=name&dir=asc&second=count&secondDir=desc'
    renderIntl(table({ sort: { params: { sort: 'second', dir: 'secondDir' } } }))
    expect(bodyNames()).toEqual(['Bravo', 'Charlie', 'alpha'])
  })

  it('offers the phone select with every sortable column in both directions', async () => {
    const user = userEvent.setup()
    renderIntl(table())
    const select = screen.getByRole('combobox', { name: 'Sort by' })
    expect(within(select).getAllByRole('option')).toHaveLength(1 + 3 * 2)

    await user.selectOptions(select, 'count:desc')
    expect(historyReplace).toHaveBeenLastCalledWith(null, '', '/admin/things?sort=count&dir=desc')
  })

  it('right-aligns numeric and date columns in head and cells', () => {
    renderIntl(table())
    expect(screen.getByRole('columnheader', { name: 'Count' })).toHaveClass('pt-r')
    expect(screen.getByRole('columnheader', { name: 'Added' })).toHaveClass('pt-r')
    expect(screen.getAllByRole('cell', { name: '10' })[0]).toHaveClass('pt-r', 'pt-num')
    expect(screen.getAllByRole('cell', { name: '2026-03-01' })[0]).toHaveClass('pt-r')
    expect(screen.getByRole('columnheader', { name: 'Plain' })).not.toHaveClass('pt-r')
  })

  it('names the sort control in Greek', () => {
    renderIntl(table(), 'el')
    expect(screen.getByRole('combobox', { name: 'Ταξινόμηση κατά' })).toBeInTheDocument()
  })
})

describe('sortTariffPlans', () => {
  const plan = (name: string, version: number, operatorName: string): TariffPlanListItem => ({
    id: name,
    operatorId: operatorName,
    operatorName,
    name,
    isActive: true,
    isDefault: false,
    lifecycleStatus: 'ACTIVE',
    validFrom: null,
    validTo: null,
    vehicleTypes: [],
    version,
    updatedAt: '2026-01-01T00:00:00Z',
  })
  const plans = [plan('B', 3, 'Zed'), plan('A', 12, 'Yan'), plan('C', 1, 'Xan')]
  const names = (items: TariffPlanListItem[]) => items.map((p) => p.name)

  it('orders the whole list before it is cut into pages', () => {
    expect(names(sortTariffPlans(plans, { sort: 'version', dir: 'desc' }, false))).toEqual([
      'A',
      'B',
      'C',
    ])
    expect(names(sortTariffPlans(plans, { sort: 'name', dir: 'asc' }, false))).toEqual([
      'A',
      'B',
      'C',
    ])
  })

  it('keeps the delivered order without a sort, and ignores the operator column when hidden', () => {
    expect(names(sortTariffPlans(plans, {}, true))).toEqual(['B', 'A', 'C'])
    expect(names(sortTariffPlans(plans, { sort: 'operator', dir: 'asc' }, false))).toEqual([
      'B',
      'A',
      'C',
    ])
    expect(names(sortTariffPlans(plans, { sort: 'operator', dir: 'asc' }, true))).toEqual([
      'C',
      'A',
      'B',
    ])
  })
})

describe('empty state action', () => {
  it('renders the action in the empty state when one is given', () => {
    renderIntl(
      table({
        rows: [],
        empty: { ...empty, action: <button type="button">Create the first one</button> },
      }),
    )
    expect(screen.getByRole('button', { name: 'Create the first one' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('offers the first operator invite, which focuses the invite field', async () => {
    const user = userEvent.setup()
    renderIntl(
      <>
        <label htmlFor="invite-email">Email</label>
        <input id="invite-email" />
        {await InviteTable({ items: [] })}
      </>,
    )
    await user.click(screen.getByRole('button', { name: 'Invite your first operator' }))
    expect(screen.getByLabelText('Email')).toHaveFocus()
  })

  it('shows the team invite action only when the plan has a seat left', async () => {
    const view = renderIntl(await TeamInvitesTable({ items: [], canInvite: true }))
    expect(screen.getByRole('button', { name: 'Invite a team member' })).toBeInTheDocument()
    view.unmount()

    renderIntl(await TeamInvitesTable({ items: [], canInvite: false }))
    expect(screen.getByText('No invites sent yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Invite a team member' })).toBeNull()
  })
})

describe('Breadcrumbs', () => {
  const crumbs = [
    { label: 'Facilities', href: '/admin/facilities' },
    { label: 'Central Park' },
  ] as const

  it('is a labelled navigation landmark ending with the current page', () => {
    renderIntl(<Breadcrumbs crumbs={crumbs} />)
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(nav).getByText('Central Park')).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getAllByRole('listitem')).toHaveLength(2)
  })

  it('derives the phone back link from the second-to-last crumb', () => {
    renderIntl(
      <Breadcrumbs
        crumbs={[
          { label: 'Operators', href: '/admin/operators' },
          { label: 'Central Park', href: '/admin/operators/o1' },
          { label: 'Edit' },
        ]}
      />,
    )
    const links = screen.getAllByRole('link', { name: 'Central Park' })
    expect(links).toHaveLength(2)
    for (const link of links) expect(link).toHaveAttribute('href', '/admin/operators/o1')
    expect(screen.getAllByRole('link', { name: 'Operators' })).toHaveLength(1)
  })

  it('renders from PageHeader beside the title', () => {
    renderIntl(<PageHeader title="Central Park" crumbs={crumbs} />)
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Central Park' })).toBeInTheDocument()
  })

  it('renders no trail without crumbs, and translates the landmark', () => {
    const view = renderIntl(<PageHeader title="Facilities" />)
    expect(screen.queryByRole('navigation')).toBeNull()
    view.unmount()

    renderIntl(<Breadcrumbs crumbs={crumbs} />, 'el')
    expect(screen.getByRole('navigation', { name: 'Διαδρομή πλοήγησης' })).toBeInTheDocument()
  })
})
