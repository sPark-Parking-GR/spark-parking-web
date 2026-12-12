// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'
import el from '../../../messages/el.json'

const save = vi.hoisted(() => vi.fn())
vi.mock('@/lib/onboarding-actions', () => ({ saveBusinessProfileAction: save }))

import { BusinessDetailsForm } from './BusinessDetailsForm'

const initial = {
  legalName: 'Acme Parking IKE',
  taxId: 'EL123456789',
  phone: '+30 210 1234567',
  website: '',
  billingAddress: '',
}

function renderForm(locked: { legalName: boolean; taxId: boolean }, messages = en, locale = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <BusinessDetailsForm initial={initial} locked={locked} />
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('BusinessDetailsForm identity lock', () => {
  it('keeps every field editable while the operator is pending', () => {
    renderForm({ legalName: false, taxId: false })
    expect(screen.getByLabelText(/Legal name/)).not.toHaveAttribute('readonly')
    expect(screen.getByLabelText(/Tax ID/)).not.toHaveAttribute('readonly')
    expect(screen.queryByText(/Contact support to change it/)).toBeNull()
  })

  it('renders filled identity fields read-only with a contact-support hint', () => {
    renderForm({ legalName: true, taxId: true })
    expect(screen.getByLabelText(/Legal name/)).toHaveAttribute('readonly')
    expect(screen.getByLabelText(/Tax ID/)).toHaveAttribute('readonly')
    expect(screen.getAllByText(/Contact support to change it/)).toHaveLength(2)
    expect(screen.getByLabelText(/Business phone/)).not.toHaveAttribute('readonly')
  })

  it('tells the server which fields were locked so it does not resend them', () => {
    const { container } = renderForm({ legalName: true, taxId: false })
    expect(container.querySelector('input[name="lockedFields"]')).toHaveValue('legalName')
  })

  it('has a Greek hint', () => {
    renderForm({ legalName: false, taxId: true }, el, 'el')
    expect(screen.getByText(/Επικοινωνήστε με την υποστήριξη/)).toBeInTheDocument()
  })
})
