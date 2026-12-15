import { describe, expect, it } from 'vitest'
import { hasPlatformPermission } from '@spark/types'
import type { AnalyticsSection } from '@spark/types'
import {
  groupNavItems,
  isNavActive,
  navForAdmin,
  navForOperator,
  navForPlatformAdmin,
  tabItemsFor,
} from './nav'

const MOBILE_HREF = '/admin/mobile-users'

describe('mobile users navigation', () => {
  it('lists the entry for super_admin only', () => {
    expect(navForAdmin('super_admin').some((item) => item.href === MOBILE_HREF)).toBe(true)
    expect(navForAdmin('platform_admin').some((item) => item.href === MOBILE_HREF)).toBe(false)
    expect(navForPlatformAdmin('platform_admin').some((item) => item.href === MOBILE_HREF)).toBe(
      false,
    )
  })
})

describe('mobile identity permissions', () => {
  const others = ['platform_admin', 'operator_admin', 'operator_staff', 'user', 'guest'] as const

  it.each(['identity:mobile.read', 'identity:mobile.manage'] as const)('%s', (permission) => {
    expect(hasPlatformPermission('super_admin', permission)).toBe(true)
    for (const role of others) {
      expect(hasPlatformPermission(role, permission)).toBe(false)
    }
  })
})

describe('ratings navigation', () => {
  it('is offered to both operator roles, even with billing off, and not to the platform tier', () => {
    for (const role of ['operator_admin', 'operator_staff'] as const) {
      expect(navForOperator(role, false).map((item) => item.href)).toContain('/dashboard/ratings')
    }
    expect(navForPlatformAdmin('platform_admin').map((item) => item.href)).not.toContain(
      '/dashboard/ratings',
    )
  })
})

describe('insights navigation', () => {
  it('is offered to both operator roles, even with billing off, and not to the platform tier', () => {
    for (const role of ['operator_admin', 'operator_staff'] as const) {
      expect(navForOperator(role, false).map((item) => item.href)).toContain('/dashboard/insights')
    }
    expect(navForPlatformAdmin('platform_admin').map((item) => item.href)).not.toContain(
      '/dashboard/insights',
    )
  })
})

describe('billing system flag navigation', () => {
  const GATED = ['/dashboard/bookings', '/dashboard/scan', '/dashboard/billing']

  it('hides bookings, scan and billing from operators while the flag is off', () => {
    for (const role of ['operator_admin', 'operator_staff'] as const) {
      const hrefs = navForOperator(role, false).map((item) => item.href)
      for (const href of GATED) expect(hrefs).not.toContain(href)
    }
  })

  it('restores them for operators once the flag is on', () => {
    const hrefs = navForOperator('operator_admin', true).map((item) => item.href)
    for (const href of GATED) expect(hrefs).toContain(href)
  })

  it('never filters the platform tier', () => {
    for (const role of ['platform_admin', 'super_admin'] as const) {
      const hrefs = navForPlatformAdmin(role).map((item) => item.href)
      expect(hrefs).toContain('/admin/bookings')
      expect(hrefs).toContain('/dashboard/scan')
    }
  })

  it('lists the settings entry for platform admins', () => {
    expect(navForAdmin('platform_admin').some((item) => item.href === '/admin/settings')).toBe(true)
  })
})

describe('ingestion navigation', () => {
  const HREF = '/admin/ingestion'

  it('is listed for platform admins and super admins only', () => {
    expect(navForAdmin('platform_admin').some((item) => item.href === HREF)).toBe(true)
    expect(navForAdmin('super_admin').some((item) => item.href === HREF)).toBe(true)
    expect(navForPlatformAdmin('platform_admin').some((item) => item.href === HREF)).toBe(true)
  })

  it('stays out of operator and rider sidebars', () => {
    for (const role of ['operator_admin', 'operator_staff'] as const) {
      expect(navForOperator(role, true).some((item) => item.href === HREF)).toBe(false)
      expect(navForAdmin(role).some((item) => item.href === HREF)).toBe(false)
    }
  })
})

describe('facility reports navigation', () => {
  const HREF = '/admin/reports'

  it('is listed in the review group for platform admins and super admins', () => {
    expect(navForAdmin('platform_admin').some((item) => item.href === HREF)).toBe(true)
    expect(navForPlatformAdmin('super_admin').some((item) => item.href === HREF)).toBe(true)
  })

  it('stays out of operator sidebars', () => {
    for (const role of ['operator_admin', 'operator_staff'] as const) {
      expect(navForOperator(role, true).some((item) => item.href === HREF)).toBe(false)
      expect(navForAdmin(role).some((item) => item.href === HREF)).toBe(false)
    }
  })
})

describe('sidebar grouping', () => {
  it('lists every platform admin route under the specified groups, in order', () => {
    const groups = groupNavItems(navForPlatformAdmin('super_admin'))
    expect(groups.map((group) => [group.id, group.items.map((item) => item.icon)])).toEqual([
      ['operations', ['overview', 'analytics', 'bookings', 'scan']],
      ['network', ['operatorDirectory', 'facilities', 'tariffs', 'operatorPlans', 'driverPlans']],
      ['review', ['onboarding', 'approvals', 'facilityReports', 'reviewModeration', 'ingestion']],
      ['accounts', ['users', 'mobileUsers', 'admins']],
      ['system', ['audit', 'trash', 'settings']],
    ])
  })

  it('never adds or drops a route when grouping', () => {
    for (const items of [
      navForPlatformAdmin('platform_admin'),
      navForOperator('operator_admin', true),
      navForOperator('operator_staff', false),
    ]) {
      const grouped = groupNavItems(items).flatMap((group) => group.items.map((i) => i.href))
      expect([...grouped].sort()).toEqual(items.map((item) => item.href).sort())
    }
  })

  it('groups an operator admin under Operations, Manage, Accounts and System', () => {
    const groups = groupNavItems(navForOperator('operator_admin', true))
    expect(groups.map((group) => group.id)).toEqual(['operations', 'manage', 'accounts', 'system'])
  })

  it('omits groups the viewer has no routes in', () => {
    const groups = groupNavItems(navForOperator('operator_staff', false))
    expect(groups.map((group) => group.id)).toEqual(['operations'])
  })
})

describe('phone tab bar items', () => {
  it('offers Home, Bookings, Scan and Analytics to the platform tier, in that order', () => {
    const hrefs = tabItemsFor(navForPlatformAdmin('platform_admin')).map((item) => item.href)
    expect(hrefs).toEqual(['/dashboard', '/admin/bookings', '/dashboard/scan', '/admin/analytics'])
  })

  it('only offers what an operator can reach', () => {
    expect(tabItemsFor(navForOperator('operator_admin', true)).map((i) => i.icon)).toEqual([
      'overview',
      'bookings',
      'scan',
    ])
    expect(tabItemsFor(navForOperator('operator_admin', false)).map((i) => i.icon)).toEqual([
      'overview',
    ])
  })
})

describe('analytics sections in the operator sidebar', () => {
  const hrefs = (role: 'operator_admin' | 'operator_staff', visible?: AnalyticsSection[]) =>
    navForOperator(role, true, visible).map((item) => item.href)

  it('keeps insights and ratings when the sections are unknown, and offers no activity pages', () => {
    const owner = hrefs('operator_admin')
    expect(owner).toContain('/dashboard/insights')
    expect(owner).toContain('/dashboard/ratings')
    expect(owner).not.toContain('/dashboard/team/activity')
    expect(hrefs('operator_staff')).not.toContain('/dashboard/me/activity')
  })

  it('hides insights unless facility insights or the portfolio is served', () => {
    expect(hrefs('operator_admin', ['ratings'])).not.toContain('/dashboard/insights')
    expect(hrefs('operator_admin', ['portfolio'])).toContain('/dashboard/insights')
    expect(hrefs('operator_staff', ['facilityInsights'])).toContain('/dashboard/insights')
  })

  it('hides ratings unless the ratings section is served', () => {
    expect(hrefs('operator_admin', ['facilityInsights'])).not.toContain('/dashboard/ratings')
    expect(hrefs('operator_staff', ['ratings'])).toContain('/dashboard/ratings')
  })

  it('offers team activity to owners whose plan serves team performance or the audit feed', () => {
    expect(hrefs('operator_admin', ['teamPerformance'])).toContain('/dashboard/team/activity')
    expect(hrefs('operator_admin', ['teamAudit'])).toContain('/dashboard/team/activity')
    expect(hrefs('operator_admin', ['revenue'])).not.toContain('/dashboard/team/activity')
    expect(hrefs('operator_staff', ['teamPerformance', 'teamAudit'])).not.toContain(
      '/dashboard/team/activity',
    )
  })

  it('offers my activity to staff whose plan serves it', () => {
    expect(hrefs('operator_staff', ['myActivity'])).toContain('/dashboard/me/activity')
    expect(hrefs('operator_staff', ['ratings'])).not.toContain('/dashboard/me/activity')
    expect(hrefs('operator_admin', ['myActivity'])).not.toContain('/dashboard/me/activity')
  })

  it('leaves the other items alone', () => {
    expect(hrefs('operator_admin', [])).toEqual([
      '/dashboard',
      '/dashboard/facilities',
      '/dashboard/tariffs',
      '/dashboard/bookings',
      '/dashboard/scan',
      '/dashboard/team',
      '/dashboard/billing',
    ])
  })

  it('does not light the team entry beside its activity child', () => {
    expect(isNavActive('/dashboard/team/activity', '/dashboard/team')).toBe(false)
    expect(isNavActive('/dashboard/team/activity', '/dashboard/team/activity')).toBe(true)
    expect(isNavActive('/dashboard/team', '/dashboard/team')).toBe(true)
  })

  it('does not filter the platform tier', () => {
    expect(navForPlatformAdmin('platform_admin').map((item) => item.href)).toContain(
      '/admin/analytics',
    )
  })
})
