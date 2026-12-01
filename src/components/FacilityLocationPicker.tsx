'use client'

import { MapPinOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { StateBlock } from '@/components/portal/StateBlock'
import { GoogleLocationPicker } from '@/components/maps/GoogleLocationPicker'

export interface LocationPickerProps {
  lat: number | null
  lng: number | null
  address?: string
  onChange?: (lat: number, lng: number) => void
  onAddressChange?: (address: string) => void
  readOnly?: boolean
}

const PROVIDER = process.env.NEXT_PUBLIC_MAP_PROVIDER ?? 'google'

export function FacilityLocationPicker(props: LocationPickerProps) {
  const t = useTranslations('facilities')
  switch (PROVIDER) {
    case 'google':
      return <GoogleLocationPicker {...props} />
    default:
      return (
        <StateBlock
          variant="bare"
          compact
          icon={<MapPinOff size={22} strokeWidth={1.8} />}
          title={t('map.unavailableTitle')}
          message={`${t('map.unsupportedProvider')} ${PROVIDER}`}
        />
      )
  }
}
