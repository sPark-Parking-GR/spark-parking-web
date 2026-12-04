import { getTranslations } from 'next-intl/server'
import { ProfileLink } from '@/components/ProfileLink'
import { MenuButton } from '@/components/NavDrawerControls'
import { TopBarTitle } from '@/components/TopBarTitle'
import { SignOutButton } from '@/components/SignOutButton'
import { LanguageSwitch } from '@/components/LanguageSwitch'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AlertsBell } from '@/components/insights/AlertsBell'
import { CommandPalette } from '@/components/portal/CommandPalette'
import type { NavItem } from '@/lib/nav'
import type { ShellAccount } from '@/lib/shell-account'

interface TopBarProps {
  account: ShellAccount
  items: NavItem[]
  isPlatform: boolean
}

export async function TopBar({ account, items, isPlatform }: TopBarProps) {
  const t = await getTranslations('shell')
  const subtitle = isPlatform ? t('subtitlePlatform') : t('subtitleOperator')

  return (
    <header className="ds-header">
      <MenuButton />
      <div className="ds-title">
        <b className="ds-title__main">{t('title')}</b>
        <TopBarTitle items={items} />
        <small>{subtitle}</small>
      </div>
      <div className="ds-spacer" />
      <CommandPalette items={items} />
      {items.some((item) => item.href === '/dashboard/insights') ? <AlertsBell /> : null}
      <LanguageSwitch />
      <ThemeToggle />
      <span className="ds-vsep" aria-hidden="true" />
      {/* The identity chip is where someone looks for "that is not my name" — so it is
          the link to the page that fixes it, rather than a nav item competing with the
          operator's actual work. */}
      <ProfileLink label={t('signedInAs', { name: account.name })} tooltip={account.email}>
        <span className="ds-who__text">
          <b>{account.name}</b>
          <small>{account.roleLabel}</small>
        </span>
        <span className="ds-avatar" aria-hidden="true">
          {account.initials}
        </span>
      </ProfileLink>
      <span className="ds-signout-slot">
        <SignOutButton />
      </span>
      <div className="ds-progress" aria-hidden="true" />
    </header>
  )
}
