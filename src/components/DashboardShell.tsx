import { cookies } from 'next/headers'
import type { ReactNode } from 'react'
import { BottomTabBar } from '@/components/BottomTabBar'
import { DashboardLoadingProvider } from '@/components/DashboardLoading'
import { NumberWheelGuard } from '@/components/NumberWheelGuard'
import { ShellFrame } from '@/components/ShellFrame'
import { Sidebar } from '@/components/Sidebar'
import { TooltipLayer } from '@/components/TooltipLayer'
import { ToastProvider } from '@/components/portal/Toast'
import { TopBar } from '@/components/TopBar'
import { tabItemsFor, type NavItem } from '@/lib/nav'
import { initialsOf } from '@/lib/shell-account'
import { currentDisplayName, roleLabelFor } from '@/lib/shell-account-server'
import { SIDEBAR_COOKIE, SIDEBAR_RAIL } from '@/lib/shell-prefs'
import { isPlatformRole } from '@spark/types'
import type { AuthUser } from '@spark/types'

interface DashboardShellProps {
  items: NavItem[]
  user: AuthUser
  extras?: ReactNode
  children: ReactNode
}

export async function DashboardShell({ items, user, extras, children }: DashboardShellProps) {
  const [displayName, roleLabel, cookieStore] = await Promise.all([
    currentDisplayName(user),
    roleLabelFor(user.role),
    cookies(),
  ])
  const name = displayName ?? user.email
  const account = {
    name,
    email: user.email,
    roleLabel,
    initials: initialsOf(name),
  }
  const isPlatform = isPlatformRole(user.role)
  const collapsed = cookieStore.get(SIDEBAR_COOKIE)?.value === SIDEBAR_RAIL

  return (
    <DashboardLoadingProvider>
      <ShellFrame initialCollapsed={collapsed}>
        <ToastProvider>
          <Sidebar items={items} account={account} isPlatform={isPlatform} />
          <div className="dashboard-main" data-shell-main>
            <TopBar account={account} items={items} isPlatform={isPlatform} />
            <div className="dashboard-scroll">
              <div className="dashboard-glow" aria-hidden="true" />
              <main className="dashboard-content">{children}</main>
            </div>
            <BottomTabBar items={tabItemsFor(items)} />
          </div>
          <TooltipLayer />
          <NumberWheelGuard />
          {extras}
        </ToastProvider>
      </ShellFrame>
    </DashboardLoadingProvider>
  )
}
