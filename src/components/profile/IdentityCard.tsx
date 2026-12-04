'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Card } from '@/components/portal/Card'
import { initialsOf } from '@/lib/shell-account'

export const DETAILS_ID = 'profile-details'
export const SECURITY_ID = 'profile-security'

interface IdentityCardProps {
  draftName: string
  savedName: string
  email: string
  roleLabel: string
  onAddName: () => void
}

function scrollParent(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.dashboard-scroll')
}

/** Highlights the section nearest the top of the scroll area, as the mockup's scroll-spy does. */
function useScrollSpy(): string {
  const [current, setCurrent] = useState(DETAILS_ID)

  useEffect(() => {
    const scroller = scrollParent()
    if (!scroller) return
    const update = () => {
      const line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.35
      let next = DETAILS_ID
      for (const id of [DETAILS_ID, SECURITY_ID]) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) next = id
      }
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
        next = SECURITY_ID
      }
      setCurrent(next)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return current
}

export function IdentityCard({
  draftName,
  savedName,
  email,
  roleLabel,
  onAddName,
}: IdentityCardProps) {
  const t = useTranslations('profile')
  const current = useScrollSpy()
  const avatarRef = useRef<HTMLSpanElement>(null)
  const previousInitials = useRef<string | null>(null)

  const name = draftName.trim()
  const shown = name || email
  const initials = initialsOf(shown)

  useEffect(() => {
    const el = avatarRef.current
    if (el && previousInitials.current !== null && previousInitials.current !== initials) {
      el.classList.remove('pt-bump')
      void el.offsetWidth
      el.classList.add('pt-bump')
    }
    previousInitials.current = initials
  }, [initials])

  const goTo = (id: string) => {
    const section = document.getElementById(id)
    if (!section) return
    section.scrollIntoView({ block: 'start' })
    window.setTimeout(() => section.querySelector<HTMLElement>('h2')?.focus(), 400)
  }

  return (
    <div className="pt-sticky">
      <Card as="aside" index={0} label={t('identity.label')} className="pt-idc">
        <div className="pt-idc__cover" aria-hidden="true" />
        <div className="pt-idc__in">
          <span ref={avatarRef} className="pt-avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="pt-idc__text">
            <b className={name ? undefined : 'pt-idc__fallback'}>{shown}</b>
            {name ? <small>{email}</small> : null}
            <span className="pt-pill pt-t-pri pt-pill--strong">
              <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
              {roleLabel}
            </span>
          </div>
        </div>
        {savedName.trim() === '' ? (
          <div className="pt-callout pt-t-warn">
            <TriangleAlert size={20} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <b>{t('identity.addNameTitle')}</b>
              <p>{t('identity.addNameText')}</p>
              <button type="button" className="pt-link pt-link--tap" onClick={onAddName}>
                {t('identity.addNameLink')}
                <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
        <nav className="pt-lnav" aria-label={t('identity.navLabel')}>
          {[
            {
              id: DETAILS_ID,
              label: t('heading'),
              icon: <UserRound size={18} strokeWidth={1.8} />,
            },
            {
              id: SECURITY_ID,
              label: t('security.heading'),
              icon: <ShieldCheck size={18} strokeWidth={1.8} />,
            },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={current === item.id ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                goTo(item.id)
              }}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </nav>
      </Card>
    </div>
  )
}
