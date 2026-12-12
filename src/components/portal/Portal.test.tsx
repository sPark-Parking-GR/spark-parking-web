// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { Building2 } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'
import el from '../../../messages/el.json'

const refresh = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ current: '' }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace, push: vi.fn() }),
  usePathname: () => '/admin/facilities',
  useSearchParams: () => new URLSearchParams(search.current),
}))

import { EmptyState } from '@/components/EmptyState'
import { Modal } from '@/components/Modal'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { SearchInput } from '@/components/SearchInput'
import { TableSkeleton } from '@/components/Skeleton'
import { StatCard } from '@/components/StatCard'
import { ViewToggle } from '@/components/ViewToggle'
import { ErrorState } from './ErrorState'
import { Field, describedBy } from './Field'
import { KeyValueGrid } from './KeyValueGrid'
import { RouteError } from './RouteError'
import { SaveFooter } from './SaveFooter'
import { StatusPill } from './StatusPill'
import { Tabs } from './Tabs'
import { ToastProvider, useToast } from './Toast'

function renderIntl(ui: ReactElement, locale: 'en' | 'el' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : el}>
      {ui}
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  refresh.mockReset()
  replace.mockReset()
  search.current = ''
  vi.useRealTimers()
})

describe('PageHeader', () => {
  it('renders the title, description, actions and the trail for detail pages', () => {
    renderIntl(
      <PageHeader
        title="Central Park"
        description="Facility details"
        crumbs={[{ label: 'Facilities', href: '/admin/facilities' }, { label: 'Central Park' }]}
        actions={<button type="button">Edit</button>}
      />,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Central Park' })).toBeInTheDocument()
    expect(screen.getByText('Facility details')).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'Facilities' })) {
      expect(link).toHaveAttribute('href', '/admin/facilities')
    }
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('renders no heading when the title is still loading', () => {
    renderIntl(<PageHeader title="" titleAccessory={<span>…</span>} />)
    expect(screen.queryByRole('heading')).toBeNull()
  })
})

describe('Pagination', () => {
  const buildHref = (skip: number) => `/admin/users?skip=${skip}`

  it('renders nothing when everything fits on one page', () => {
    const { container } = renderIntl(
      <Pagination skip={0} take={20} total={20} buildHref={buildHref} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('disables Previous on the first page and links Next to the following one', () => {
    renderIntl(<Pagination skip={0} take={20} total={45} buildHref={buildHref} />)
    const nav = screen.getByRole('navigation', { name: 'Pagination' })

    expect(within(nav).queryByRole('link', { name: 'Previous' })).toBeNull()
    expect(within(nav).getByText('Previous').closest('[aria-disabled]')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(within(nav).getByRole('link', { name: 'Next' })).toHaveAttribute(
      'href',
      '/admin/users?skip=20',
    )
    expect(nav).toHaveTextContent('1–20 of 45')
  })

  it('disables Next on the last page and links Previous back', () => {
    renderIntl(<Pagination skip={40} take={20} total={45} buildHref={buildHref} />)
    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute(
      'href',
      '/admin/users?skip=20',
    )
    expect(screen.queryByRole('link', { name: 'Next' })).toBeNull()
    expect(screen.getByRole('navigation')).toHaveTextContent('41–45 of 45')
  })

  it('speaks the active locale', () => {
    renderIntl(<Pagination skip={20} take={20} total={45} buildHref={buildHref} />, 'el')
    const nav = screen.getByRole('navigation', { name: 'Σελιδοποίηση' })
    expect(within(nav).getByRole('link', { name: 'Προηγούμενη' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Επόμενη' })).toBeInTheDocument()
    expect(nav).toHaveTextContent('21–40 από 45')
  })
})

describe('states', () => {
  it('announces an empty state politely, framed as a card by default', () => {
    const { container } = renderIntl(
      <EmptyState title="No facilities yet" message="Add your first facility." />,
    )
    const state = screen.getByRole('status')
    expect(state).toHaveTextContent('No facilities yet')
    expect(state).toHaveTextContent('Add your first facility.')
    expect(container.querySelector('.pt-statecard')).toContainElement(state)
  })

  it('sits unframed inside a card when inset', () => {
    const { container } = renderIntl(
      <EmptyState
        variant="inset"
        title="Nothing here"
        message="Try another filter."
        action={<a href="/x">Clear filters</a>}
      />,
    )
    expect(container.querySelector('.pt-statecard')).toBeNull()
    expect(screen.getByRole('link', { name: 'Clear filters' })).toBeInTheDocument()
  })

  it('raises an error state as an alert whose retry calls back', async () => {
    const onRetry = vi.fn()
    renderIntl(<ErrorState onRetry={onRetry} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t load this data')
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('offers no retry when retrying cannot help', () => {
    renderIntl(<ErrorState message="You no longer have access." />)
    expect(screen.getByRole('alert')).toHaveTextContent('You no longer have access.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('route error keeps the page head and refetches before resetting', async () => {
    const reset = vi.fn()
    renderIntl(<RouteError reset={reset} title="Bookings" description="All reservations" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Bookings' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load this page')

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refresh).toHaveBeenCalledOnce()
    expect(reset).toHaveBeenCalledOnce()
  })

  it('table skeleton announces loading once and hides its placeholder cells', () => {
    const { container } = renderIntl(<TableSkeleton rows={3} columns={4} />)
    expect(screen.getByRole('status', { name: 'Loading data' })).toBeInTheDocument()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(container.querySelector('.pt-tblwrap')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('Modal', () => {
  function Harness({ onClose = () => undefined }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Modal
          open={open}
          title="Suspend operator"
          onClose={() => {
            onClose()
            setOpen(false)
          }}
        >
          <p className="pt-modal__text">They lose access immediately.</p>
        </Modal>
      </>
    )
  }

  it('is a modal dialog named by its title, focused on open and returning focus on close', async () => {
    const user = userEvent.setup()
    renderIntl(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await user.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Suspend operator' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()
    expect(dialog.closest('.pt-layer')).not.toBeNull()

    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('closes on Escape and on a press outside, not on a press inside', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    renderIntl(<Harness onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.mouseDown(screen.getByText('They lose access immediately.'))
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()

    await user.click(screen.getByRole('button', { name: 'Open' }))
    const overlay = screen.getByRole('dialog').parentElement as HTMLElement
    fireEvent.mouseDown(overlay)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('SaveFooter', () => {
  it('reads clean with Save disabled and no Discard', () => {
    renderIntl(<SaveFooter dirty={false} pending={false} onDiscard={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('All changes saved')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Discard' })).toBeNull()
  })

  it('offers Discard and Save while dirty', async () => {
    const onDiscard = vi.fn()
    const { container } = renderIntl(<SaveFooter dirty pending={false} onDiscard={onDiscard} />)
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes')
    expect(container.querySelector('.pt-cfoot--dirty')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(onDiscard).toHaveBeenCalledOnce()
  })

  it('shows progress while saving, then a short Saved', () => {
    const { rerender } = renderIntl(<SaveFooter dirty pending />)
    const save = screen.getByRole('button', { name: 'Saving…' })
    expect(save).toBeDisabled()
    expect(save).toHaveAttribute('aria-busy', 'true')

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <SaveFooter dirty={false} pending={false} justSaved />
      </NextIntlClientProvider>,
    )
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveClass('pt-btn--ok')
  })
})

describe('Field', () => {
  it('labels its control and points it at the help and error lines', () => {
    renderIntl(
      <Field id="cap" label="Capacity" help="Spaces available to drivers." error="Too large">
        <input
          id="cap"
          className="pt-input"
          aria-invalid="true"
          aria-describedby={describedBy('cap', { help: true, error: true })}
        />
      </Field>,
    )
    const input = screen.getByLabelText('Capacity')
    expect(input).toHaveAccessibleDescription('Too large Spaces available to drivers.')
    expect(screen.getByRole('alert')).toHaveTextContent('Too large')
  })

  it('describes nothing when there is no help or error', () => {
    expect(describedBy('cap', {})).toBeUndefined()
  })
})

describe('display primitives', () => {
  it('status pill carries its tone and text', () => {
    renderIntl(
      <StatusPill tone="good" dot pulse>
        Active
      </StatusPill>,
    )
    const pill = screen.getByText('Active')
    expect(pill).toHaveClass('pt-pill', 'pt-t-good')
    expect(pill.querySelector('.pt-pill__dot--pulse')).toHaveAttribute('aria-hidden', 'true')
  })

  it('stat card keeps the legacy tones and exposes its hint and link', () => {
    const { container } = renderIntl(
      <StatCard
        label="Facilities"
        value={12}
        hint="Facilities you operate"
        icon={Building2}
        tone="success"
        href="/admin/facilities"
        trend="3 unpublished"
      />,
    )
    expect(container.querySelector('.pt-tile')).toHaveClass('pt-t-green')
    expect(screen.getByRole('button', { name: 'Facilities you operate' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Facilities' })).toHaveAttribute(
      'href',
      '/admin/facilities',
    )
    expect(container.querySelector('.pt-kpi__val')).toHaveTextContent('12')
  })

  it('tabs mark the active one as the current page', () => {
    renderIntl(
      <Tabs
        label="Status"
        items={[
          { href: '/b', label: 'All', active: false },
          { href: '/b?status=active', label: 'Active', active: true, count: 4 },
        ]}
      />,
    )
    const nav = screen.getByRole('navigation', { name: 'Status' })
    expect(within(nav).getByRole('link', { name: 'Active 4' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'All' })).not.toHaveAttribute('aria-current')
  })

  it('key-value grid pairs each label with its value', () => {
    renderIntl(
      <KeyValueGrid
        items={[
          { label: 'Email', value: 'anna@example.com' },
          { label: 'Address', value: 'Main St 1', wide: true },
        ]}
      />,
    )
    const terms = screen.getAllByRole('term')
    expect(terms.map((t) => t.textContent)).toEqual(['Email', 'Address'])
    expect(screen.getAllByRole('definition')[1]).toHaveTextContent('Main St 1')
  })

  it('toast announces into a live region that stays mounted', () => {
    vi.useFakeTimers()
    function Harness() {
      const { show } = useToast()
      return (
        <button type="button" onClick={() => show('Facility saved')}>
          Save
        </button>
      )
    }
    renderIntl(
      <ToastProvider>
        <Harness />
      </ToastProvider>,
    )
    const region = screen.getByRole('status')
    expect(region).toBeEmptyDOMElement()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(region).toHaveTextContent('Facility saved')
    expect(region).toHaveClass('pt-toast--on')

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(region).not.toHaveClass('pt-toast--on')
  })
})

describe('URL-driven controls', () => {
  it('view toggle presses the current view and switches through the URL', async () => {
    search.current = 'q=park&skip=20'
    renderIntl(<ViewToggle />)
    const group = screen.getByRole('group', { name: 'View' })
    expect(within(group).getByRole('button', { name: 'Table' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(within(group).getByRole('button', { name: 'Map' }))
    expect(replace).toHaveBeenCalledWith('/admin/facilities?q=park&skip=20&view=map', {
      scroll: false,
    })
  })

  it('search falls back to a translated placeholder and resets paging on input', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    search.current = 'skip=40'
    renderIntl(<SearchInput />)
    const box = screen.getByRole('searchbox', { name: 'Search…' })

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).type(box, 'abc')
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(replace).toHaveBeenLastCalledWith('/admin/facilities?q=abc', { scroll: false })
  })
})
