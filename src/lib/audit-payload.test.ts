import { describe, expect, it } from 'vitest'
import { describePayload, formatPayloadValue } from './audit-payload'

describe('describePayload', () => {
  it('returns nothing for a missing payload', () => {
    expect(describePayload(null)).toEqual({ changes: [], details: [] })
    expect(describePayload(undefined)).toEqual({ changes: [], details: [] })
    expect(describePayload({})).toEqual({ changes: [], details: [] })
  })

  it('reads a from/to pair as one change and keeps the other keys as details', () => {
    expect(
      describePayload({ from: 'operator_staff', to: 'operator_admin', reason: 'promo' }),
    ).toEqual({
      changes: [{ field: 'value', before: 'operator_staff', after: 'operator_admin' }],
      details: [{ field: 'reason', value: 'promo' }],
    })
  })

  it('reads <field>From / <field>To pairs', () => {
    expect(describePayload({ kindFrom: 'BUSINESS', kindTo: 'FREE_PUBLIC' }).changes).toEqual([
      { field: 'kind', before: 'BUSINESS', after: 'FREE_PUBLIC' },
    ])
  })

  it('diffs before/after objects and lists only fields that changed', () => {
    const view = describePayload({
      before: { name: 'A', price: 1, same: true },
      after: { name: 'B', price: 1, same: true, added: 'x' },
    })

    expect(view.changes).toEqual([
      { field: 'name', before: 'A', after: 'B' },
      { field: 'added', before: '—', after: 'x' },
    ])
    expect(view.details).toEqual([])
  })

  it('flattens nested details with dotted paths and serialises arrays', () => {
    expect(describePayload({ meta: { source: 'webhook' }, ids: ['a', 'b'] }).details).toEqual([
      { field: 'meta.source', value: 'webhook' },
      { field: 'ids', value: '["a","b"]' },
    ])
  })

  it('shows a scalar payload as a single value', () => {
    expect(describePayload('enabled').details).toEqual([{ field: 'value', value: 'enabled' }])
  })

  it('does not pair a lone <field>From without its <field>To', () => {
    const view = describePayload({ kindFrom: 'BUSINESS' })
    expect(view.changes).toEqual([])
    expect(view.details).toEqual([{ field: 'kindFrom', value: 'BUSINESS' }])
  })
})

describe('formatPayloadValue', () => {
  it('renders null as a dash, strings verbatim and everything else as JSON', () => {
    expect(formatPayloadValue(null)).toBe('—')
    expect(formatPayloadValue('x')).toBe('x')
    expect(formatPayloadValue(3)).toBe('3')
    expect(formatPayloadValue(false)).toBe('false')
    expect(formatPayloadValue({ a: 1 })).toBe('{"a":1}')
  })
})
