import { describe, expect, it } from 'vitest'
import { DASHBOARD_HOME, safeReturnPath } from './safe-return-path'

describe('safeReturnPath', () => {
  it.each([
    ['/dashboard/bookings'],
    ['/dashboard/bookings?status=open'],
    ['/dashboard/bookings?status=open#top'],
    ['/admin/operators/42'],
    ['/'],
    // Still encoded, so a path on this origin, never a separator the browser strips.
    ['/%09/evil.example'],
  ])('keeps the same-origin path %s', (from) => {
    expect(safeReturnPath(from)).toBe(from)
  })

  it('returns the normalised path, not the raw input', () => {
    expect(safeReturnPath('/dashboard/../admin/operators')).toBe('/admin/operators')
  })

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['relative', 'dashboard'],
    ['absolute URL', 'https://evil.example/phish'],
    ['protocol-relative', '//evil.example'],
    ['backslash-smuggled', '/\\evil.example'],
    ['backslash after the slash', '/\\/evil.example'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['a tab between the slashes', '/\t/evil.example'],
    ['a newline between the slashes', '/\n/evil.example'],
    ['a carriage return between the slashes', '/\r/evil.example'],
    ['a decoded %09', `/${decodeURIComponent('%09')}/evil.example`],
    ['a decoded %0a', `/${decodeURIComponent('%0a')}/evil.example`],
    ['a NUL byte', '/\u0000/evil.example'],
    ['DEL', '/\u007f/evil.example'],
    ['dot segments collapsing to //', '/.//evil.example'],
    ['parent segments collapsing to //', '/..//evil.example'],
  ])('falls back to the dashboard for %s', (_name, from) => {
    expect(safeReturnPath(from)).toBe(DASHBOARD_HOME)
  })
})
