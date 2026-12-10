// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'
import el from '../../messages/el.json'
import type { TariffDraft, TariffPlanListItem } from '@/lib/tariff-api'

const replace = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ current: '' }))
const actions = vi.hoisted(() => ({
  save: vi.fn(),
  simulate: vi.fn(),
  remove: vi.fn(),
  assignments: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace, push: vi.fn() }),
  usePathname: () => '/admin/tariffs',
  useSearchParams: () => new URLSearchParams(search.current),
}))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace: namespace as 'tariffs' }),
  getLocale: async () => 'en',
}))

vi.mock('@/lib/tariff-actions', () => ({
  saveTariffPlanAction: actions.save,
  simulateTariffAction: actions.simulate,
  deleteTariffPlanAction: actions.remove,
  getTariffAssignmentsAction: actions.assignments,
}))

vi.mock('./LifecycleActionButton', () => ({
  LifecycleActionButton: ({ action, resourceLabel }: { action: string; resourceLabel: string }) => (
    <button type="button">{`${action} ${resourceLabel}`}</button>
  ),
}))

import { CapsEditor } from './CapsEditor'
import { DefaultReplacementModal } from './DefaultReplacementModal'
import { DeleteTariffButton } from './DeleteTariffButton'
import { PlanMetaFields } from './PlanMetaFields'
import { QuoteSimulator } from './QuoteSimulator'
import { RateGrid } from './RateGrid'
import { TariffEditor } from './TariffEditor'
import { TariffEditorSkeleton } from './TariffEditorSkeleton'
import { TariffOperatorFilter } from './TariffOperatorFilter'
import { TariffPlanTable } from './TariffPlanTable'
import { TiersEditor } from './TiersEditor'
import { WindowsEditor } from './WindowsEditor'
import { DateTimePicker } from './pickers/DateTimePicker'
import { NumberStepper } from './portal/NumberStepper'

function renderIntl(ui: ReactElement, locale: 'en' | 'el' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : el}>
      {ui}
    </NextIntlClientProvider>,
  )
}

function renderWithToasts(ui: ReactElement) {
  return renderIntl(<ToastProvider>{ui}</ToastProvider>)
}

beforeEach(() => {
  actions.save.mockResolvedValue({ ok: true })
  actions.simulate.mockResolvedValue({ ok: false, errorKey: 'errors.fixConfigToPreview' })
  actions.remove.mockResolvedValue({ ok: true })
  actions.assignments.mockResolvedValue({ count: 3 })
})

afterEach(() => {
  cleanup()
  replace.mockReset()
  search.current = ''
  for (const fn of Object.values(actions)) fn.mockReset()
})

const DRAFT: TariffDraft = {
  name: 'Standard',
  isActive: true,
  isDefault: false,
  validFrom: null,
  validTo: null,
  timezone: 'Europe/Athens',
  graceMinutes: 0,
  incrementMinutes: 60,
  vehicleTypes: [],
  tiers: [{ key: 't1', fromMinute: 0, toMinute: null, unit: 'per_block', blockMinutes: 60 }],
  windows: [{ key: 'w1', label: 'All day', dayMask: 127, startMinute: 0, endMinute: 1440 }],
  rates: [{ tierKey: 't1', windowKey: 'w1', priceCents: 150, currency: 'EUR' }],
  caps: [],
}

function plan(overrides: Partial<TariffPlanListItem> = {}): TariffPlanListItem {
  return {
    id: 'p1',
    operatorId: 'o1',
    operatorName: 'Acme Parking',
    name: 'City centre',
    isActive: true,
    isDefault: false,
    lifecycleStatus: 'ACTIVE',
    validFrom: null,
    validTo: null,
    vehicleTypes: [],
    version: 3,
    updatedAt: '2026-08-31T10:00:00.000Z',
    ...overrides,
  }
}

describe('TariffPlanTable', () => {
  it('renders a labelled table with a link, status, vehicles and validity per plan', async () => {
    const ui = await TariffPlanTable({
      items: [
        plan({ isDefault: true }),
        plan({ id: 'p2', name: 'Night', isActive: false, vehicleTypes: ['car', 'van'] }),
      ],
      basePath: '/admin/tariffs',
      showOperator: true,
    })
    renderIntl(ui)

    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Operator' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'City centre' })).toHaveAttribute(
      'href',
      '/admin/tariffs/p1',
    )
    expect(screen.getByText('Default')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByText('All vehicles')).toBeInTheDocument()
    expect(screen.getByText('Car, Van')).toBeInTheDocument()
    expect(screen.getAllByText('Always')).toHaveLength(2)
    expect(screen.getAllByText('v3', { selector: 'td' })).toHaveLength(2)
  })

  it('offers archive and purge only to roles that may use them, and only on active plans', async () => {
    const ui = await TariffPlanTable({
      items: [plan(), plan({ id: 'p2', name: 'Old', lifecycleStatus: 'ARCHIVED' })],
      canWrite: true,
      canPurge: true,
    })
    renderIntl(ui)

    expect(screen.getByRole('button', { name: 'archive City centre' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'tombstone City centre' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Old/ })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
  })

  it('has no actions column for read-only roles', async () => {
    renderIntl(await TariffPlanTable({ items: [plan()] }))
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).toBeNull()
  })
})

describe('TariffOperatorFilter', () => {
  it('sets operatorId, drops skip and keeps the other params', async () => {
    search.current = 'q=night&skip=40'
    renderIntl(<TariffOperatorFilter operators={[{ id: 'o1', name: 'Acme Parking' }]} />)

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by operator' }),
      'o1',
    )
    expect(replace).toHaveBeenCalledWith('/admin/tariffs?q=night&operatorId=o1', { scroll: false })
  })

  it('clears the param when All operators is chosen', async () => {
    search.current = 'operatorId=o1'
    renderIntl(<TariffOperatorFilter operators={[{ id: 'o1', name: 'Acme Parking' }]} />)

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Filter by operator' }), '')
    expect(replace).toHaveBeenCalledWith('/admin/tariffs', { scroll: false })
  })
})

describe('NumberStepper', () => {
  it('steps within its bounds and disables the buttons at the limits', async () => {
    const onChange = vi.fn()
    renderIntl(
      <NumberStepper
        id="n"
        label="grace"
        value={5}
        step={5}
        min={0}
        max={10}
        onChange={onChange}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Increase grace' }))
    expect(onChange).toHaveBeenLastCalledWith(10)
    await userEvent.click(screen.getByRole('button', { name: 'Decrease grace' }))
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('disables decrease at the minimum and increase at the maximum', () => {
    renderIntl(<NumberStepper id="n" label="grace" value={0} max={0} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Decrease grace' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Increase grace' })).toBeDisabled()
  })

  it('formats the shown value', () => {
    renderIntl(
      <NumberStepper
        id="n"
        label="cap"
        value={250}
        formatValue={(c) => `€${(c / 100).toFixed(2)}`}
        onChange={vi.fn()}
      />,
    )
    expect(screen.getByText('€2.50')).toBeInTheDocument()
  })
})

function PickerHarness({ mode, initial }: { mode: 'date' | 'time' | 'datetime'; initial: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <DateTimePicker mode={mode} value={value} onChange={setValue} ariaLabel="When" />
      <output data-testid="value">{value}</output>
    </>
  )
}

describe('DateTimePicker', () => {
  it('shows the placeholder, opens a dialog and picks a day in date mode', async () => {
    renderIntl(<PickerHarness mode="date" initial="" />)
    const trigger = screen.getByRole('button', { name: 'When' })
    expect(trigger).toHaveTextContent('Select…')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'When' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const days = within(dialog).getAllByRole('button', { name: /\d{4}/ })
    await userEvent.click(days[10] as HTMLElement)
    expect(screen.getByTestId('value').textContent).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('picks hour and minute in time mode and keeps the dialog open until Done', async () => {
    renderIntl(<PickerHarness mode="time" initial="08:00" />)
    await userEvent.click(screen.getByRole('button', { name: 'When' }))

    const hours = screen.getByRole('group', { name: 'Hour' })
    const minutes = screen.getByRole('group', { name: 'Minute' })
    await userEvent.click(within(hours).getByRole('button', { name: '14' }))
    await userEvent.click(within(minutes).getByRole('button', { name: '30' }))
    expect(screen.getByTestId('value')).toHaveTextContent('14:30')
    expect(within(hours).getByRole('button', { name: '14' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows 24:00 verbatim and closes on Escape returning focus to the trigger', async () => {
    renderIntl(<PickerHarness mode="time" initial="24:00" />)
    const trigger = screen.getByRole('button', { name: 'When' })
    expect(trigger).toHaveTextContent('24:00')

    await userEvent.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('shows both a calendar and time columns in datetime mode', async () => {
    renderIntl(<PickerHarness mode="datetime" initial="2026-08-31T09:15" />)
    const trigger = screen.getByRole('button', { name: 'When' })
    expect(trigger).toHaveTextContent('31 Aug 2026 · 09:15')

    await userEvent.click(trigger)
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Hour' })).toBeInTheDocument()
    expect(screen.getByText('Time')).toBeInTheDocument()
  })

  it('translates its chrome', async () => {
    renderIntl(<PickerHarness mode="date" initial="" />, 'el')
    const trigger = screen.getByRole('button', { name: 'When' })
    expect(trigger).toHaveTextContent('Επιλέξτε…')
    await userEvent.click(trigger)
    expect(screen.getByRole('button', { name: 'Προηγούμενος μήνας' })).toBeInTheDocument()
  })
})

describe('PlanMetaFields', () => {
  it('edits the name and reports a patch', async () => {
    const onChange = vi.fn()
    renderIntl(<PlanMetaFields draft={DRAFT} onChange={onChange} />)

    const name = screen.getByRole('textbox', { name: /Plan name/ })
    expect(name).toHaveValue('Standard')
    await userEvent.type(name, '!')
    expect(onChange).toHaveBeenLastCalledWith({ name: 'Standard!' })
  })

  it('exposes active and default as switches; turning default on clears the vehicle types', async () => {
    const onChange = vi.fn()
    const { rerender } = renderIntl(<PlanMetaFields draft={DRAFT} onChange={onChange} />)

    const active = screen.getByRole('switch', { name: /^Active/ })
    expect(active).toBeChecked()
    await userEvent.click(active)
    expect(onChange).toHaveBeenLastCalledWith({ isActive: false })

    const def = screen.getByRole('switch', { name: /Default plan/ })
    expect(def).toBeEnabled()

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <PlanMetaFields draft={{ ...DRAFT, vehicleTypes: ['car'] }} onChange={onChange} />
      </NextIntlClientProvider>,
    )
    const restricted = screen.getByRole('switch', { name: /Default plan/ })
    expect(restricted).toBeEnabled()
    expect(screen.getByText(/Turning this on clears the vehicle types/)).toBeInTheDocument()
    await userEvent.click(restricted)
    expect(onChange).toHaveBeenLastCalledWith({ isDefault: true, vehicleTypes: [] })
  })

  it('turns the default off once a vehicle type is chosen', async () => {
    const onChange = vi.fn()
    renderIntl(<PlanMetaFields draft={{ ...DRAFT, isDefault: true }} onChange={onChange} />)
    const group = screen.getByRole('group', { name: /Vehicle types/ })
    await userEvent.click(within(group).getByRole('button', { name: 'Car' }))
    expect(onChange).toHaveBeenLastCalledWith({ vehicleTypes: ['car'], isDefault: false })
  })

  it('names the vehicle group by its label and toggles a type', async () => {
    const onChange = vi.fn()
    renderIntl(<PlanMetaFields draft={DRAFT} onChange={onChange} />)

    const group = screen.getByRole('group', { name: /Vehicle types/ })
    await userEvent.click(within(group).getByRole('button', { name: 'Van' }))
    expect(onChange).toHaveBeenLastCalledWith({ vehicleTypes: ['van'], isDefault: false })
  })

  it('picks the time zone from a searchable list that starts on Athens', async () => {
    const onChange = vi.fn()
    renderIntl(<PlanMetaFields draft={{ ...DRAFT, timezone: '' }} onChange={onChange} />)
    const zone = screen.getByRole('combobox', { name: /Timezone/ })
    expect(zone).toHaveValue('Europe/Athens')
    await userEvent.clear(zone)
    await userEvent.type(zone, 'new york')
    await userEvent.click(screen.getByRole('option', { name: /America\/New York/ }))
    expect(onChange).toHaveBeenLastCalledWith({ timezone: 'America/New_York' })
  })

  it('steps grace minutes by five', async () => {
    const onChange = vi.fn()
    renderIntl(<PlanMetaFields draft={DRAFT} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Increase Grace minutes' }))
    expect(onChange).toHaveBeenLastCalledWith({ graceMinutes: 5 })
  })
})

describe('WindowsEditor', () => {
  it('toggles weekdays through pressed buttons inside a named group', async () => {
    const onChange = vi.fn()
    renderIntl(<WindowsEditor windows={DRAFT.windows} onChange={onChange} />)

    const days = screen.getByRole('group', { name: /Days/ })
    const mon = within(days).getByRole('button', { name: 'Mon' })
    expect(mon).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(mon)
    expect(onChange).toHaveBeenLastCalledWith([{ ...DRAFT.windows[0], dayMask: 127 & ~1 }])
  })

  it('warns when a used day is not covered end to end', () => {
    renderIntl(
      <WindowsEditor
        windows={[{ key: 'w1', label: 'Day', dayMask: 1, startMinute: 60, endMinute: 600 }]}
        onChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent(/not cleanly tiled.*Mon/)
  })

  it('adds a window and will not remove the last one', async () => {
    const onChange = vi.fn()
    renderIntl(<WindowsEditor windows={DRAFT.windows} onChange={onChange} />)

    expect(screen.getByRole('button', { name: 'Remove window' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Add window' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]).toHaveLength(2)
  })
})

describe('TiersEditor', () => {
  it('splits the open tier when a tier is added and keeps one open-ended tier last', async () => {
    const onChange = vi.fn()
    renderIntl(<TiersEditor tiers={DRAFT.tiers} onChange={onChange} />)

    expect(screen.getByDisplayValue('∞ (open)')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add tier' }))
    const next = onChange.mock.calls[0]?.[0]
    expect(next).toHaveLength(2)
    expect(next[0]).toMatchObject({ fromMinute: 0, toMinute: 60 })
    expect(next[1]).toMatchObject({ fromMinute: 60, toMinute: null })
  })

  it('disables removal of the only tier', () => {
    renderIntl(<TiersEditor tiers={DRAFT.tiers} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Remove tier' })).toBeDisabled()
  })
})

describe('RateGrid', () => {
  it('gives every cell an accessible name and reports prices in cents', async () => {
    const onChangeRate = vi.fn()
    renderIntl(
      <RateGrid
        tiers={DRAFT.tiers}
        windows={DRAFT.windows}
        rates={DRAFT.rates}
        currency="EUR"
        onChangeRate={onChangeRate}
        onChangeCurrency={vi.fn()}
      />,
    )

    const cell = screen.getByRole('spinbutton', { name: /Price for T1 · 0–∞m, All day/ })
    expect(cell).toHaveValue(1.5)
    fireEvent.change(cell, { target: { value: '2.4' } })
    expect(onChangeRate).toHaveBeenLastCalledWith('t1', 'w1', 240)
    expect(screen.getByRole('rowheader', { name: /T1/ })).toBeInTheDocument()
  })

  it('flags a missing cell as invalid', () => {
    renderIntl(
      <RateGrid
        tiers={DRAFT.tiers}
        windows={DRAFT.windows}
        rates={[]}
        currency="EUR"
        onChangeRate={vi.fn()}
        onChangeCurrency={vi.fn()}
      />,
    )
    expect(screen.getByRole('spinbutton')).toBeInvalid()
  })
})

describe('CapsEditor', () => {
  it('explains an empty list and adds a stay cap', async () => {
    const onChange = vi.fn()
    renderIntl(<CapsEditor caps={[]} onChange={onChange} />)

    expect(screen.getByText('No caps set. Totals are not clamped.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add cap' }))
    expect(onChange).toHaveBeenCalledWith([{ windowMinutes: 1440, capCents: 0, scope: 'stay' }])
  })

  it('edits and removes an existing cap', async () => {
    const onChange = vi.fn()
    renderIntl(
      <CapsEditor
        caps={[{ windowMinutes: 1440, capCents: 500, scope: 'stay' }]}
        onChange={onChange}
      />,
    )

    expect(screen.getByText('€5.00')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Increase Cap (€)' }))
    expect(onChange).toHaveBeenLastCalledWith([
      { windowMinutes: 1440, capCents: 505, scope: 'stay' },
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Remove cap' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

describe('QuoteSimulator', () => {
  const base = {
    startsAt: '2026-08-31T09:00',
    endsAt: '2026-08-31T12:00',
    vehicleType: 'car' as const,
    vehicleTypes: [] as ('car' | 'van')[],
    pending: false,
    onChange: vi.fn(),
  }

  it('shows the hint before the first result', () => {
    renderIntl(<QuoteSimulator {...base} result={null} />)
    expect(screen.getByText('Adjust the plan to preview a quote.')).toBeInTheDocument()
  })

  const QUOTE = {
    ok: true as const,
    quote: {
      durationMinutes: 180,
      billableMinutes: 180,
      totalCents: 450,
      currency: 'EUR',
      lineItems: [
        {
          label: 'All day',
          durationMinutes: 180,
          unitPriceCents: 150,
          quantity: 3,
          subtotalCents: 450,
        },
      ],
    },
  }

  it('shows the total up front, keeps the breakdown closed and flags a pending refresh', () => {
    renderIntl(<QuoteSimulator {...base} pending result={QUOTE} />)

    expect(screen.getByText('Updating…')).toBeInTheDocument()
    expect(screen.getByText('Total').closest('div')).toHaveTextContent(/^Total€4\.50$/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Try a stay against the plan as you edit it.' }),
    ).toBeInTheDocument()
  })

  it('pins the breakdown on click and closes it on a click or focus outside', async () => {
    const user = userEvent.setup()
    renderIntl(
      <>
        <QuoteSimulator {...base} result={QUOTE} />
        <button type="button">Elsewhere</button>
      </>,
    )
    const more = screen.getByRole('button', { name: 'Breakdown' })

    await user.click(more)
    const dialog = screen.getByRole('dialog', { name: /How the total is built/ })
    expect(within(dialog).getByRole('columnheader', { name: 'Subtotal' })).toBeInTheDocument()
    expect(within(dialog).getByRole('cell', { name: '€4.50' })).toBeInTheDocument()
    expect(more).toHaveAttribute('aria-expanded', 'true')

    await user.click(within(dialog).getByText('All day'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(more)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    screen.getByRole('button', { name: 'Elsewhere' }).focus()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens the breakdown on hover, keeps it while the pointer is over it, closes it on leaving', async () => {
    const user = userEvent.setup()
    renderIntl(
      <>
        <QuoteSimulator {...base} result={QUOTE} />
        <p>Outside</p>
      </>,
    )
    const more = screen.getByRole('button', { name: 'Breakdown' })

    await user.hover(more)
    const dialog = screen.getByRole('dialog')
    await user.hover(dialog)
    await new Promise((r) => setTimeout(r, 250))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.unhover(dialog)
    await user.hover(screen.getByText('Outside'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('announces a failed quote as a status', () => {
    renderIntl(
      <QuoteSimulator {...base} result={{ ok: false, errorKey: 'errors.fixConfigToPreview' }} />,
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Fix the tariff configuration to preview a quote.',
    )
  })

  it('reports the chosen vehicle type', async () => {
    const onChange = vi.fn()
    renderIntl(
      <QuoteSimulator {...base} vehicleTypes={['car', 'van']} result={null} onChange={onChange} />,
    )
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Vehicle type/ }), 'van')
    expect(onChange).toHaveBeenCalledWith({ vehicleType: 'van' })
  })
})

describe('TariffEditor', () => {
  it('starts clean in edit mode and tracks unsaved changes with Discard', async () => {
    renderIntl(<TariffEditor mode="edit" planId="p1" plan={DRAFT} plans={[]} />)

    expect(screen.getByText('All changes saved')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Discard' })).toBeNull()

    const name = screen.getByRole('textbox', { name: /Plan name/ })
    await userEvent.type(name, ' 2')
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByRole('textbox', { name: /Plan name/ })).toHaveValue('Standard')
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
    expect(
      await screen.findByText('Fix the tariff configuration to preview a quote.'),
    ).toBeVisible()
  })

  it('treats a new plan as unsaved and labels the button Create plan', async () => {
    renderIntl(<TariffEditor mode="create" plan={DRAFT} />)
    expect(screen.getByRole('button', { name: 'Create plan' })).toBeEnabled()
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    await screen.findByText('Fix the tariff configuration to preview a quote.')
  })

  it('blocks saving and lists what to fix when the draft is invalid', async () => {
    renderIntl(<TariffEditor mode="edit" planId="p1" plan={DRAFT} plans={[]} />)

    await userEvent.clear(screen.getByRole('textbox', { name: /Plan name/ }))
    expect(screen.getByText('Fix before saving')).toBeInTheDocument()
    expect(screen.getByText('Plan name is required.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('submits the draft and surfaces a failed save as an alert', async () => {
    actions.save.mockResolvedValue({ ok: false, errorKey: 'errors.genericError' })
    renderIntl(<TariffEditor mode="edit" planId="p1" plan={DRAFT} plans={[]} />)

    await userEvent.type(screen.getByRole('textbox', { name: /Plan name/ }), ' 2')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    )
    expect(actions.save).toHaveBeenCalled()
    const formData = actions.save.mock.calls[0]?.[3] as FormData
    expect(JSON.parse(formData.get('draft') as string)).toMatchObject({ name: 'Standard 2' })
  })

  it('offers an upgrade link when the plan limit is hit on an operator account', async () => {
    actions.save.mockResolvedValue({ ok: false, errorKey: 'errors.limitExceeded' })
    renderIntl(<TariffEditor mode="create" plan={DRAFT} />)

    await userEvent.click(screen.getByRole('button', { name: 'Create plan' }))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('link', { name: 'Upgrade your plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
  })

  it('only shows the visibility card to platform admins creating a plan', async () => {
    const { rerender } = renderIntl(<TariffEditor mode="create" plan={DRAFT} />)
    expect(screen.queryByRole('textbox', { name: 'Operator ID' })).toBeNull()

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <TariffEditor mode="create" plan={DRAFT} isPlatformAdmin />
      </NextIntlClientProvider>,
    )
    expect(screen.getByRole('textbox', { name: 'Operator ID' })).toBeInTheDocument()
    await screen.findByText('Fix the tariff configuration to preview a quote.')
  })

  it('asks for a replacement default when the API says the plan is the default', async () => {
    actions.save.mockResolvedValue({
      ok: false,
      errorKey: 'errors.genericError',
      requiresDefaultReplacement: true,
    })
    renderIntl(
      <TariffEditor
        mode="edit"
        planId="p1"
        plan={DRAFT}
        plans={[plan({ id: 'p1' }), plan({ id: 'p2', name: 'Fallback plan' })]}
      />,
    )

    await userEvent.type(screen.getByRole('textbox', { name: /Plan name/ }), ' 2')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    const dialog = await screen.findByRole('dialog', { name: 'Choose a new default plan' })
    expect(within(dialog).getByRole('combobox', { name: 'New default plan' })).toHaveValue('p2')
  })
})

describe('DefaultReplacementModal', () => {
  it('confirms the selected candidate', async () => {
    const onConfirm = vi.fn()
    renderIntl(
      <DefaultReplacementModal
        open
        onClose={vi.fn()}
        candidates={[
          { id: 'a', name: 'Alpha' },
          { id: 'b', name: 'Beta' },
        ]}
        pending={false}
        error={null}
        onConfirm={onConfirm}
      />,
    )

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'New default plan' }), 'b')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onConfirm).toHaveBeenCalledWith('b')
  })

  it('explains when there is nothing to choose and blocks confirming', () => {
    renderIntl(
      <DefaultReplacementModal
        open
        onClose={vi.fn()}
        candidates={[]}
        pending={false}
        error="Conflict"
        onConfirm={vi.fn()}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Conflict')
    expect(screen.getByText(/No other active plan/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
  })

  it('closes on Cancel and Escape', async () => {
    const onClose = vi.fn()
    renderIntl(
      <DefaultReplacementModal
        open
        onClose={onClose}
        candidates={[{ id: 'a', name: 'Alpha' }]}
        pending={false}
        error={null}
        onConfirm={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('DeleteTariffButton', () => {
  it('opens a confirmation that names how many facilities are affected, then deletes', async () => {
    renderWithToasts(<DeleteTariffButton planId="p1" plans={[]} />)

    await userEvent.click(screen.getByRole('button', { name: 'Delete tariff plan' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete tariff plan' })
    expect(
      await within(dialog).findByText(/unassign the plan from 3 facilities/),
    ).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete plan' }))
    expect(actions.remove).toHaveBeenCalledWith('p1', undefined)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('status')).toHaveTextContent('Tariff plan deleted')
  })

  it('shows a refusal inside the dialog', async () => {
    actions.remove.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    renderWithToasts(<DeleteTariffButton planId="p1" plans={[]} />)

    await userEvent.click(screen.getByRole('button', { name: 'Delete tariff plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You are not allowed to manage this plan.',
    )
  })

  it('switches to the replacement dialog when the plan is the operator default', async () => {
    actions.remove.mockResolvedValue({
      ok: false,
      errorKey: 'errors.genericError',
      requiresDefaultReplacement: true,
    })
    renderWithToasts(
      <DeleteTariffButton
        planId="p1"
        plans={[plan({ id: 'p1' }), plan({ id: 'p2', name: 'Other' })]}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Delete tariff plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete plan' }))
    expect(
      await screen.findByRole('dialog', { name: 'Choose a new default plan' }),
    ).toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    renderWithToasts(<DeleteTariffButton planId="p1" plans={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete tariff plan' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('TariffEditorSkeleton', () => {
  it('is hidden from assistive tech so the route announces loading once', () => {
    const { container } = renderIntl(<TariffEditorSkeleton />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
