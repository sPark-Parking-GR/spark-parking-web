import { describe, expect, it } from 'vitest'
import { AUDIT_ACTION_ALIASES, AUDIT_ACTIONS as WRITTEN, LEGACY_AUDIT_ACTIONS } from '@spark/types'
import en from '../../messages/en.json'
import el from '../../messages/el.json'
import { actionLabel, actionTone, AUDIT_ACTIONS } from './audit-format'

type Catalogue = { insights: { audit: { actions: Record<string, string> } } }

function translatorFor(catalogue: Catalogue) {
  const actions = catalogue.insights.audit.actions
  return (key: string) => {
    const name = key.replace(/^actions\./, '')
    const label = actions[name]
    if (!label) throw new Error(`missing label ${key}`)
    return label
  }
}

/**
 * The API's own test proves every action it writes is in the shared AUDIT_ACTIONS list;
 * this proves every action in that list (and every legacy one still in the table) renders
 * with a real label in both locales. Together an action cannot reach the page raw.
 */
describe('audit action labels', () => {
  const everyAction = [...WRITTEN, ...LEGACY_AUDIT_ACTIONS]

  it.each([
    ['en', en],
    ['el', el],
  ] as const)('labels every written and legacy action in %s', (_locale, catalogue) => {
    const t = translatorFor(catalogue as Catalogue)
    const unlabelled = everyAction.filter((action) => {
      try {
        return actionLabel(t, action) === action.replace(/[._]/g, ' ')
      } catch {
        return true
      }
    })
    expect(unlabelled).toEqual([])
  })

  it('offers every current action in the filter', () => {
    expect(WRITTEN.filter((action) => !AUDIT_ACTIONS.includes(action))).toEqual([])
  })

  it('hides a legacy name from the filter only when its successor already matches it', () => {
    const aliased = new Set<string>(Object.values(AUDIT_ACTION_ALIASES).flat())
    for (const legacy of LEGACY_AUDIT_ACTIONS) {
      expect(AUDIT_ACTIONS.includes(legacy)).toBe(!aliased.has(legacy))
    }
  })

  it('labels a renamed action and its legacy name identically', () => {
    const t = translatorFor(en as Catalogue)
    for (const [current, olds] of Object.entries(AUDIT_ACTION_ALIASES)) {
      for (const old of olds ?? []) expect(actionLabel(t, old)).toBe(actionLabel(t, current))
    }
  })

  it('humanises an action it has never heard of instead of throwing', () => {
    expect(actionLabel(() => 'unused', 'brand_new.thing_done')).toBe('brand new thing done')
    expect(actionTone('brand_new.thing_done')).toBe('primary')
    expect(actionTone('toString')).toBe('primary')
  })
})
