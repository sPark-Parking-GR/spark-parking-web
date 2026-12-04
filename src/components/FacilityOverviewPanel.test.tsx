// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import type { AdminFacility } from '@/lib/api'

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'facilities' }),
}))

import { FacilityOverviewPanel } from './FacilityOverviewPanel'

const FACILITY = {
  id: 'f1',
  operatorId: 'o1',
  kind: 'BUSINESS',
  name: 'Central Garage',
  address: '1 Ermou St',
  lat: 37.97,
  lng: 23.72,
  totalCapacity: 120,
  onlineQuota: 40,
  bookedOnlineSpots: 10,
  vehicleTypes: ['car'],
  heightRestrictionCm: null,
  openingHours: { is24h: true },
  amenities: ['valet', 'free_wifi', 'cctv'],
  cancellationPolicy: '',
  isActive: true,
  isPublished: true,
  rank: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
} as AdminFacility

afterEach(cleanup)

describe('FacilityOverviewPanel amenities', () => {
  it('shows translated labels grouped by category and humanises unknown keys', async () => {
    const panel = await FacilityOverviewPanel({ facility: FACILITY })
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        {panel}
      </NextIntlClientProvider>,
    )

    const card = screen
      .getByRole('heading', { name: 'Amenities' })
      .closest('section') as HTMLElement
    const text = card.textContent ?? ''
    expect(text.indexOf('Security')).toBeLessThan(text.indexOf('Vehicles'))
    expect(within(card).getByText('CCTV')).toBeInTheDocument()
    expect(within(card).getByText('Valet')).toBeInTheDocument()
    expect(within(card).getByText('Free wifi')).toBeInTheDocument()
    expect(within(card).queryByText('valet')).toBeNull()
  })
})
