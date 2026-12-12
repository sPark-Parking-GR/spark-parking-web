'use client'

import Image from 'next/image'
import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { CircleCheck, TriangleAlert } from 'lucide-react'
import { LegalFooterLinks } from './LegalConsent'
import { SparkMark } from './SparkMark'

const OCCUPANCY_CELLS = Array.from({ length: 60 }, (_, index) => {
  const roll = (index * 37 + 11) % 10
  const state = roll < 5 ? 'taken' : roll < 8 ? 'free' : 'held'
  return { state, pulses: index % 7 === 0, delay: (index % 5) * 0.6 }
})

function BrandLockup({ gradientId }: { gradientId: string }) {
  const t = useTranslations('authShell')

  return (
    <span className="pt-auth__lockup">
      <SparkMark size={34} className="pt-auth__mark" gradientId={gradientId} title={t('logoAlt')} />
      <Image
        src="/sPark_title.png"
        alt={t('logoAlt')}
        width={302}
        height={72}
        priority
        className="pt-auth__wordmark"
      />
    </span>
  )
}

export function AuthNote({
  tone,
  title,
  hint,
  leaving,
  onGone,
}: {
  tone: 'ok' | 'warn'
  title: string
  hint?: ReactNode
  leaving?: boolean
  onGone?: () => void
}) {
  const Icon = tone === 'ok' ? CircleCheck : TriangleAlert

  return (
    <div
      className={`pt-note pt-t-${tone === 'ok' ? 'good' : 'warn'}${leaving ? ' pt-note--leaving' : ''}`}
      role="status"
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onGone?.()
      }}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      <div className="pt-note__body">
        <strong>{title}</strong>
        {hint ? <span>{hint}</span> : null}
      </div>
    </div>
  )
}

interface AuthShellProps {
  titleId: string
  title: string
  subtitle?: ReactNode
  tagline: string
  heroTitle: string
  heroSubtitle: string
  isExiting?: boolean
  notice?: ReactNode
  children: ReactNode
}

/**
 * The frame every auth page shares: brand, a side panel with a per-page headline over the
 * decorative facility grid, the form column and the legal footer (the ambient glow lives on
 * .pt-auth). `isExiting` drives the exit classes the login page has always used, so any
 * page that can succeed and move on hands off identically.
 *
 * Layout: two columns from 900px, a centred card from 600px, a bare full-height column below.
 */
export function AuthShell({
  titleId,
  title,
  subtitle,
  tagline,
  heroTitle,
  heroSubtitle,
  isExiting = false,
  notice,
  children,
}: AuthShellProps) {
  return (
    <div className="pt-auth__layout">
      <section className={isExiting ? 'pt-auth__hero pt-auth__hero--exiting' : 'pt-auth__hero'}>
        <BrandLockup gradientId="spark-auth-hero-grad" />
        <p className="pt-auth__headline">{heroTitle}</p>
        <p className="pt-auth__lead">{heroSubtitle}</p>
        <div className="pt-auth__occ" aria-hidden="true">
          {OCCUPANCY_CELLS.map((cell, index) => (
            <span
              key={index}
              className={`pt-auth__cell pt-auth__cell--${cell.state}${cell.pulses ? ' pt-auth__cell--pulse' : ''}`}
              style={cell.pulses ? { animationDelay: `${cell.delay}s` } : undefined}
            />
          ))}
        </div>
      </section>

      <div className="pt-auth__panel">
        <div className="pt-auth__stack">
          <div className={isExiting ? 'pt-auth__brand pt-auth__brand--exiting' : 'pt-auth__brand'}>
            <BrandLockup gradientId="spark-auth-grad" />
            <p className="pt-auth__tagline">{tagline}</p>
          </div>

          <section
            className={isExiting ? 'pt-auth__card pt-auth__card--exiting' : 'pt-auth__card'}
            aria-labelledby={titleId}
          >
            <h1 id={titleId} className="pt-auth__title">
              {title}
            </h1>
            {subtitle ? <p className="pt-auth__context">{subtitle}</p> : null}
            {notice}
            {children}
          </section>
          <LegalFooterLinks />
        </div>
      </div>
    </div>
  )
}
